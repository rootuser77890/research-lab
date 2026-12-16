# Research Lab website

From the Research Lab folder in PowerShell, run `node websites/preview.mjs` with Node.js installed.
Open http://localhost:3000 and keep the terminal running. Press Ctrl+C to stop.

## First edit

Open lab/index.html in a text editor. Find the h1 heading and replace My first website with My Research Lab.
Save and watch the browser refresh. GitHub Desktop shows the edit in Changes.
Review the highlighted lines. Commit saves a local version. Push origin copies it to GitHub.
Neither action publishes a public website.

## How it works

- lab/index.html contains the page and links to the other two files.
- lab/style.css controls colors, spacing and phone layout.
- lab/script.js handles the counter, theme, progress and notes.
- preview.mjs serves the page locally and tells the browser when files change.

Notes, progress and theme are stored in browser storage for this address. Clearing site data removes them.
The counter resets on reload. No browser data is committed to Git.
