# Spendly

A lightweight, privacy-focused, offline-first Expense Tracker Progressive Web App (PWA).

## Features

- **Offline PWA**: Fully functional offline; installable directly to your home screen or desktop.
- **Budgets**: Set and monitor category and monthly spending targets.
- **Reports**: Visual charts and spending breakdowns powered by Chart.js.
- **CSV Export**: Export your complete transaction history to CSV format.
- **Backup & Restore**: Simple JSON export and import for seamless data management and recovery.
- **Dark Mode**: Built-in support for light and dark themes.

## Project Structure

- `index.html` — Main application containing UI markup, styling, and JavaScript logic (no frameworks).
- `manifest.webmanifest` — Web App Manifest defining PWA metadata, theme colors, and icons.
- `sw.js` — Service worker enabling offline caching and asset management.
- `icon.svg` — Standard vector app icon.
- `icon-maskable.svg` — Maskable vector icon optimized for Android adaptive icons.
- `icon-192.png`, `icon-512.png` — Standard PNG icons generated from `icons.html`.
- `icon-maskable-192.png`, `icon-maskable-512.png` — Maskable PNG icons for Android devices.
- `icons.html` — Browser-based utility page to generate and download PNG icons from SVG.

## How to Host for Free

### GitHub Pages
1. Create a new repository on GitHub and push the project files.
2. Navigate to repository **Settings** > **Pages**.
3. Under **Build and deployment** > **Branch**, select `main` (or `master`) and root (`/`), then click **Save**.
4. Your PWA will be published and live at your GitHub Pages URL.

### Netlify
1. Log in to [Netlify](https://www.netlify.com/).
2. Drag and drop the project folder directly into the Netlify dashboard.
3. The site deploys instantly with an HTTPS-enabled `.netlify.app` URL.

### Local Testing
To test the PWA locally via an HTTP server:
```bash
python -m http.server 8000
```
Open [http://localhost:8000](http://localhost:8000) in your browser.

## How to Install on Phone

1. Open the hosted URL in **Google Chrome** on your Android device (HTTPS required).
2. Tap the **"Install app"** button within the application, **OR**
3. Open the Chrome menu (**⋮**) and tap **"Add to Home screen"** or **"Install app"**.
4. The app installs to your home screen and app drawer, functioning completely offline after the initial load.

## How to Back Up Data

All data is stored locally in your browser's IndexedDB.

- **Export Backup**: Open **Settings** in the app and tap **"Export Backup"** to download your data as a JSON file.
- **Restore Backup**: Open **Settings**, tap **"Import Backup"**, and choose your previously saved JSON file.
- **Safe Storage**: Store backup JSON files in Google Drive, Dropbox, or your preferred cloud storage.
- **Backup Reminders**: The app automatically prompts you to create a backup if you have not exported one in the last 30 days.

## Tech Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (no external frameworks)
- **Database**: IndexedDB (client-side storage)
- **Visualizations**: Chart.js 4.4.4
- **Offline & PWA**: Service Worker API & Web App Manifest

## License

[MIT](LICENSE)
