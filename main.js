const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');
const { spawn } = require('child_process');
const isDev = process.env.NODE_ENV === 'development';

let mainWindow = null;
const tabProcesses = new Map();

function expandHome(p) {
  if (!p) return os.homedir();
  const str = String(p).trim();
  if (str === '~') return os.homedir();
  if (str.startsWith('~/')) return path.join(os.homedir(), str.slice(2));
  return str;
}

function resolveCwd(rawPath) {
  const expanded = expandHome(rawPath || '~');
  const resolved = path.resolve(expanded);
  try {
    if (fs.statSync(resolved).isDirectory()) return resolved;
  } catch (_) {}
  return os.homedir();
}

function killTabProcess(tabId, signal = 'SIGTERM') {
  const entry = tabProcesses.get(tabId);
  if (!entry || !entry.proc) return;
  try {
    entry.proc.kill(signal);
  } catch (_) {}
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Anchor',
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.disableHardwareAcceleration();

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  for (const tabId of tabProcesses.keys()) {
    killTabProcess(tabId, 'SIGTERM');
  }
});

ipcMain.handle('app:quit', () => {
  app.quit();
});

ipcMain.handle('pty:spawn', (_event, { tabId, cwd, cols = 80, rows = 24 } = {}) => {
  if (tabProcesses.has(tabId)) {
    return { ok: true, reused: true };
  }
  const resolvedCwd = resolveCwd(cwd);
  const helperPath = path.join(__dirname, 'pty-helper.py');
  const proc = spawn('python3', ['-u', helperPath, resolvedCwd, String(cols), String(rows)], {
    cwd: resolvedCwd,
    env: { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor' },
    stdio: ['pipe', 'pipe', 'pipe', 'pipe'],
  });

  const ctrl = proc.stdio[3];
  tabProcesses.set(tabId, { proc, ctrl });

  const sendData = (chunk) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('pty:data', {
        tabId,
        data: chunk.toString('utf8'),
      });
    }
  };

  proc.stdout.on('data', sendData);
  proc.stderr.on('data', sendData);

  proc.on('close', (code) => {
    tabProcesses.delete(tabId);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('pty:exit', { tabId, code });
    }
  });

  proc.on('error', (err) => {
    tabProcesses.delete(tabId);
    sendData(Buffer.from(`\r\n[pty error: ${err.message}]\r\n`));
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('pty:exit', { tabId, code: 1 });
    }
  });

  return { ok: true, cwd: resolvedCwd };
});

ipcMain.handle('pty:write', (_event, { tabId, data } = {}) => {
  const entry = tabProcesses.get(tabId);
  if (entry?.proc?.stdin?.writable) {
    entry.proc.stdin.write(data);
  }
  return { ok: true };
});

ipcMain.handle('pty:resize', (_event, { tabId, cols, rows } = {}) => {
  const entry = tabProcesses.get(tabId);
  if (entry?.ctrl?.writable) {
    entry.ctrl.write(`${JSON.stringify({ cols, rows })}\n`);
  }
  return { ok: true };
});

ipcMain.handle('pty:close', (_event, { tabId } = {}) => {
  killTabProcess(tabId, 'SIGTERM');
  tabProcesses.delete(tabId);
  return { ok: true };
});
