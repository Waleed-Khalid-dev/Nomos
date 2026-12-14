# Nomos Desktop App (Electron + Instant Native Window)

Nomos runs both as a **native desktop application** and simultaneously as a **local web app** on `http://127.0.0.1:8000`.

## Quick Launch (Works Immediately — Zero Extra Downloads)

Double-click [`Launch-Nomos-Desktop.bat`](../Launch-Nomos-Desktop.bat) or run:

```powershell
.\.venv\Scripts\nomos.exe desktop
```

- Automatically starts the local Python FastAPI engine on `http://127.0.0.1:8000`.
- Uses the full **Electron** wrapper (`desktop/main.js`) if installed, or launches an instant standalone **Chromium/Edge native app window** (zero browser tabs, zero address bar) if offline/without Electron downloaded.
- Shuts down its background server cleanly when you close the app window.

## Optional Full Electron Runtime Install

If you want to run with the bundled Electron binary directly:

```bash
cd desktop
npm install
npm start
```
