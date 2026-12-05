# 7-OH Overdose Watch v0.1

Independent public surveillance of fatal opioid overdoses and documented connections to 7-OH. The launch archives contain no incident, report, or correction entries. Dashboard dashes indicate that project records are pending.

## Review locally

Serve this folder over HTTP so the browser can load the JSON files. With Python installed, run `python -m http.server 8000 --bind 127.0.0.1` from this folder, then open [http://127.0.0.1:8000](http://127.0.0.1:8000). The site has no runtime dependencies.

## Publish on GitHub Pages

1. Create a public GitHub repository, for example `7ohwatch`.
2. Commit the **contents** of this folder to the repository's `main` branch. Include `.nojekyll` and put `index.html` at the repository root.
3. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select **main** and **/ (root)**, then save.
4. Once the deployment completes, open the URL shown in Settings. For a project repository it normally follows the pattern `https://USERNAME.github.io/7ohwatch/`.

[GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Publish reviewed data

- `data/incidents.json` holds an array of incident objects. Required fields are `id` (stable unique string), `date` (event date in YYYY-MM-DD), `fatalities` (positive integer), `substances` (array of consistent display labels, or empty), `status` (`Confirmed` or `Suspected`), `source_title`, and `source_url` (HTTP or HTTPS). Also supply `state` (consistent two-letter postal abbreviation, or empty if unknown), `location` (city or county, or empty), `summary` (brief evidence description), and `oh_link` (short documented connection or empty). If the event date is unknown, hold the incident until it can be verified.
- `data/reports.json` holds objects with `date`, `title`, `summary`, and optional `sources` (array of objects with `title` and `url`). Summarize coverage, new evidence, and limits for the reporting window.
- `data/corrections.json` uses the report format and accepts an optional `record_id`. Explain what changed and why.
- Run `node tools/export-csv.cjs` after editing incidents. Review and commit the JSON and regenerated CSV together. Keep private notes and personal identifiers out of the public repository.
- Review the Federal Register timeline against the published order when available. The December 9 date on this version comes from the public-inspection copy.

The report archive is maintained through review and commits. The scheduled research task has no publishing connection in v0.1. The geographic coverage metric counts states represented in project records. The dashboard plots reported fatalities by month. A geographic map and a pre/post baseline comparison are outside this release, pending comparable data.
