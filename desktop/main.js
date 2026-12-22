const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 520,
    backgroundColor: '#050008',
    title: 'NEON ARCADE',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => win.show());

  // Links in the game (like the Vault link) open in the normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); }
  });

  if (process.env.NA_SMOKE) {
    const fs = require('fs');
    const out = process.env.NA_SMOKE;
    win.webContents.once('did-finish-load', async () => {
      let info;
      try {
        info = await win.webContents.executeJavaScript(
          "({title: document.title, canvas: !!document.getElementById('game'), tabs: document.querySelectorAll('#tab-arcade').length, storage: (function(){try{localStorage.setItem('na_probe','1');return localStorage.getItem('na_probe')==='1';}catch(e){return false;}})()})"
        );
      } catch (err) { info = { error: err && err.message }; }
      fs.writeFileSync(out, JSON.stringify(info));
      app.quit();
    });
  }
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
