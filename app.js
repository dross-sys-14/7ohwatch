'use strict';

const get = id => document.getElementById(id);
const form = get('filters');
const themeButton = get('theme');
const number = new Intl.NumberFormat('en-US');
const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.textContent = theme === 'light' ? 'Dark mode' : 'Light mode';
}

let savedTheme;
try { savedTheme = localStorage.getItem('7ohwatch-theme'); } catch {}
setTheme(savedTheme === 'light' ? 'light' : 'dark');
themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  setTheme(theme);
  try { localStorage.setItem('7ohwatch-theme', theme); } catch {}
});

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function sourceLink(url, title) {
  const link = element('a', title);
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      link.href = parsed.href;
      return link;
    }
  } catch {}
  return element('span', title);
}

async function readData(file) {
  const response = await fetch('./data/' + file + '.json');
  if (!response.ok) throw new Error(file + ' returned HTTP ' + response.status);
  const records = await response.json();
  if (!Array.isArray(records)) throw new Error(file + ' must contain an array');
  return records;
}

function fillSelect(select, values) {
  for (const value of [...new Set(values)].filter(Boolean).sort()) {
    const option = element('option', value);
    option.value = value;
    select.append(option);
  }
}

function drawDashboard(records) {
  const total = records.reduce((sum, record) => sum + record.fatalities, 0);
  get('dataset-status').textContent = records.length
    ? number.format(records.length) + ' published incident records'
    : 'Awaiting reviewed incident reports';
  if (!records.length) {
    get('trend').replaceChildren(element('p', 'Trends will appear when incident records are published.', 'empty'));
    return;
  }

  get('fatalities').textContent = number.format(total);
  get('linked').textContent = number.format(records.filter(record => record.oh_link).length);
  get('states').textContent = number.format(new Set(records.map(record => record.state).filter(Boolean)).size);

  const months = new Map();
  for (const record of records) {
    const key = record.date.slice(0, 7);
    months.set(key, (months.get(key) || 0) + record.fatalities);
  }
  const maximum = Math.max(1, ...months.values());
  const bars = element('ul', undefined, 'bars');
  for (const key of [...months.keys()].sort()) {
    const count = months.get(key);
    const item = element('li');
    const bar = element('span', undefined, 'bar');
    bar.setAttribute('aria-hidden', 'true');
    bar.style.width = (100 * count / maximum) + '%';
    item.append(element('span', month.format(new Date(key + '-01T00:00:00Z'))), bar, element('strong', number.format(count)));
    bars.append(item);
  }
  get('trend').replaceChildren(bars);
}

function tableMessage(message) {
  const row = element('tr');
  const cell = element('td', message);
  cell.colSpan = 7;
  row.append(cell);
  get('incident-rows').replaceChildren(row);
}

function drawIncidents(records) {
  const { query, state, substance, from, to } = Object.fromEntries(new FormData(form));
  if (from && to && from > to) {
    get('results').textContent = 'The end date must be on or after the start date.';
    tableMessage('Adjust the date range to see records.');
    return;
  }

  const term = query.trim().toLowerCase();
  const matches = records.filter(record => {
    const searchable = [record.id, record.state, record.location, record.summary, record.oh_link, ...record.substances];
    return (!term || searchable.join(' ').toLowerCase().includes(term))
      && (!state || record.state === state)
      && (!substance || record.substances.includes(substance))
      && (!from || record.date >= from)
      && (!to || record.date <= to);
  });
  if (!matches.length) {
    get('results').textContent = '';
    tableMessage(records.length ? 'No records match these filters.' : 'No incident records have been published yet.');
    return;
  }

  get('results').textContent = number.format(matches.length) + ' of ' + number.format(records.length) + ' records';
  const rows = document.createDocumentFragment();
  for (const record of matches) {
    const row = element('tr');
    const evidence = element('td');
    evidence.append(element('strong', record.status));
    if (record.summary) evidence.append(element('div', record.summary));
    const source = element('td');
    source.append(sourceLink(record.source_url, record.source_title));
    row.append(
      element('td', record.date),
      element('td', [record.location, record.state].filter(Boolean).join(', ') || 'Unknown'),
      element('td', number.format(record.fatalities)),
      element('td', record.substances.join(', ') || 'Unknown'),
      evidence,
      element('td', record.oh_link || 'Unknown'),
      source
    );
    rows.append(row);
  }
  get('incident-rows').replaceChildren(rows);
}

function newestFirst(a, b) {
  return b.date.localeCompare(a.date);
}

async function loadIncidents() {
  try {
    const records = (await readData('incidents')).sort(newestFirst);
    drawDashboard(records);
    fillSelect(form.elements.state, records.map(record => record.state));
    fillSelect(form.elements.substance, records.flatMap(record => record.substances));
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('input', () => drawIncidents(records));
    form.addEventListener('reset', () => requestAnimationFrame(() => drawIncidents(records)));
    form.hidden = false;
    drawIncidents(records);
  } catch {
    get('dataset-status').textContent = 'Incident archive unavailable';
    get('trend').replaceChildren(element('p', 'Trend data is unavailable.', 'empty'));
    tableMessage('Incident records could not load. Try refreshing or use the CSV download.');
  }
}

async function loadArchive(file, target, emptyText) {
  const container = get(target);
  try {
    const items = (await readData(file)).sort(newestFirst);
    if (!items.length) {
      container.replaceChildren(element('p', emptyText, 'empty'));
      return;
    }
    const archive = document.createDocumentFragment();
    for (const item of items) {
      const entry = element('details');
      entry.append(element('summary', item.date + ' · ' + item.title), element('p', item.summary));
      if (item.record_id) entry.append(element('p', 'Record ' + item.record_id));
      if (item.sources?.length) {
        const sources = element('ul');
        for (const source of item.sources) {
          const row = element('li');
          row.append(sourceLink(source.url, source.title));
          sources.append(row);
        }
        entry.append(sources);
      }
      archive.append(entry);
    }
    container.replaceChildren(archive);
  } catch {
    container.replaceChildren(element('p', 'This archive could not load. Try refreshing.', 'empty'));
  }
}

loadIncidents();
loadArchive('reports', 'report-list', 'No daily reports have been published yet.');
loadArchive('corrections', 'correction-list', 'No corrections have been published yet.');
