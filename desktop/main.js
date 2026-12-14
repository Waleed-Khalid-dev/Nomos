'use strict';

const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const { spawn, execSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '..');
const HOST = process.env.NOMOS_HOST || '127.0.0.1';
const PORT = Number(process.env.NOMOS_PORT || 8000);
const SERVER_URL = `http://${HOST}:${PORT}`;
const HEALTH_URL = `${SERVER_URL}/api/health`;
const ICON_PATH = path.join(REPO_ROOT, 'docs', 'design', 'nomos-logo.jpeg');

let mainWindow = null;
let backendProcess = null;
let startedBackendHere = false;

function resolvePythonExecutable() {
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(REPO_ROOT, '.venv', 'Scripts', 'python.exe'),
          'python',
          'py',
        ]
      : [
          path.join(REPO_ROOT, '.venv', 'bin', 'python'),
          'python3',
          'python',
        ];

  for (const candidate of candidates) {
    if (path.isAbsolute(candidate)) {
      if (fs.existsSync(candidate)) return candidate;
    } else {
      return candidate;
    }
  }
  return 'python';
}

function checkHealthOnce(timeoutMs = 800) {
  return new Promise((resolve) => {
    const req = http.get(HEALTH_URL, { timeout: timeoutMs }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(maxWaitMs = 20000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < maxWaitMs) {
    const ok = await checkHealthOnce(700);
    if (ok) return true;
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

async function ensureBackendRunning() {
  const alreadyUp = await checkHealthOnce(500);
  if (alreadyUp) {
    startedBackendHere = false;
    return true;
  }

  const pyExe = resolvePythonExecutable();
  const env = {
    ...process.env,
    NOMOS_POLICY_PATH: path.join(REPO_ROOT, 'nomos.yaml'),
    NOMOS_DB_PATH: path.join(REPO_ROOT, 'nomos.db'),
    PYTHONUNBUFFERED: '1',
  };

  backendProcess = spawn(
    pyExe,
    [
      '-m',
      'uvicorn',
      'nomos.api.app:app',
      '--host',
      HOST,
      '--port',
      String(PORT),
    ],
    {
      cwd: REPO_ROOT,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    }
  );
  startedBackendHere = true;

  backendProcess.on('exit', () => {
    backendProcess = null;
  });

  return waitForServer(20000);
}

function stopBackend() {
  if (!startedBackendHere || !backendProcess || !backendProcess.pid) return;
  const pid = backendProcess.pid;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${pid} /T /F`, { stdio: 'ignore' });
    } else {
      process.kill(pid, 'SIGTERM');
    }
  } catch {
    // ignore if already exited
  }
  backendProcess = null;
}

function splashDataUrl() {
  const html = `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body {
          margin: 0; height: 100vh; display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 14px;
          background: #0B1628; color: #FAF3EB;
          font-family: system-ui, -apple-system, Segoe UI, sans-serif;
        }
        .ring {
          width: 44px; height: 44px; border-radius: 999px;
          border: 3px solid rgba(242,116,98,0.25);
          border-top-color: #F27462;
          animation: spin 0.9s linear infinite;
        }
        h1 { margin: 0; font-size: 24px; letter-spacing: 0.04em; }
        p { margin: 0; font-size: 13px; color: #94A3B8; }
        @keyframes spin { to { transform: rotate(360deg); } }
      </style>
    </head>
    <body>
      <div class="ring"></div>
      <h1>NOMOS</h1>
      <p>Starting deterministic firewall engine on ${SERVER_URL} ...</p>
    </body>
  </html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

function buildAppMenu() {
  const template = [
    {
      label: 'Nomos',
      submenu: [
        {
          label: `Open in Web Browser (${SERVER_URL})`,
          click: () => shell.openExternal(SERVER_URL),
        },
        { type: 'separator' },
        { role: 'reload', label: 'Reload Command Center' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'quit', label: 'Quit Nomos' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function createWindow() {
  buildAppMenu();

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#0B1628',
    title: 'Nomos — Codified Law for Autonomous AI Agents',
    icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    autoHideMenuBar: true,
    show: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Open external links (like GitHub) in the OS default browser, not inside Electron
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(SERVER_URL)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  await mainWindow.loadURL(splashDataUrl());

  const ready = await ensureBackendRunning();
  if (!ready) {
    dialog.showErrorBox(
      'Nomos Backend Failed to Start',
      `Could not reach Nomos FastAPI server at ${HEALTH_URL}.\n\nEnsure Python dependencies are installed (pip install -e .) and port ${PORT} is free.`
    );
    app.quit();
    return;
  }

  if (mainWindow && !mainWindow.isDestroyed()) {
    await mainWindow.loadURL(SERVER_URL);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  stopBackend();
});

app.on('window-all-closed', () => {
  stopBackend();
  if (process.platform !== 'darwin') app.quit();
});
