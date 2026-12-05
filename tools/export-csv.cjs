const fs = require('node:fs');
const path = require('node:path');
const data = path.join(__dirname, '..', 'data');
const records = JSON.parse(fs.readFileSync(path.join(data, 'incidents.json'), 'utf8'));
const columns = ['id', 'date', 'state', 'location', 'fatalities', 'substances', 'status', 'oh_link', 'summary', 'source_title', 'source_url'];

function csvCell(value) {
  const text = Array.isArray(value) ? value.join(' | ') : String(value ?? '');
  const safe = /^[\s\uFEFF]*[=+\-@\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

const ids = new Set();
const rows = records.map(record => {
  const date = new Date(record.date + 'T00:00:00Z');
  if (!record.id || ids.has(record.id) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(record.date) ||
      !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== record.date ||
      !Number.isSafeInteger(record.fatalities) || record.fatalities < 1 ||
      !Array.isArray(record.substances) || record.substances.some(value => typeof value !== 'string') ||
      !['Confirmed', 'Suspected'].includes(record.status) ||
      !record.source_title || !/^https?:$/.test(new URL(record.source_url).protocol)) {
    throw new Error('Check incident record ' + (record.id || '(missing ID)'));
  }
  ids.add(record.id);
  return columns.map(column => csvCell(record[column])).join(',');
});
fs.writeFileSync(path.join(data, 'incidents.csv'), [columns.join(','), ...rows, ''].join('\r\n'));
