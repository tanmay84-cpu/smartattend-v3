# Smart Attendance System V3.0

## Files
Upload every file and the `icons` folder to the root of your GitHub repository.

## Run locally
For best results, use VS Code Live Server. PWA installation and service workers require HTTPS or localhost.

## GitHub Pages
1. Upload `index.html`, `style.css`, `script.js`, `manifest.json`, `service-worker.js`, and `icons/`.
2. In Settings → Pages, select Deploy from branch → main → /(root).
3. Open your published HTTPS URL and refresh.
4. On mobile Chrome use the browser menu → Install app / Add to Home screen.

## Important
- Data is stored only in the current browser on the current device. It does not automatically sync between phones or computers.
- Export JSON backups regularly. Clearing browser storage or changing browser/device can make local data unavailable.
- PDF, Excel, and charts use online CDN libraries and need internet. Core attendance functions work offline after the app has been cached.
- This version has no login, cloud database, or secure multi-user access. It is suitable as a local student project/demo, not as a secure official college record system.
