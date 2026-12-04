const { app, BrowserWindow, powerSaveBlocker } = require('electron');
const path = require('path');

// Windows launches screensavers with /s (run), /c (configure) or /p (preview).
const flag = process.argv.slice(1).map(a => a.toLowerCase()).find(a => /^[\/-][scp]/.test(a));
const mode = flag ? flag[1] : null;

if (mode === 'p') {
  app.exit(0); // tiny preview pane in Windows settings: nothing to draw
} else {
  app.whenReady().then(() => {
    const saver = mode === 's';
    const config = mode === 'c';
    const win = new BrowserWindow({
      fullscreen: !config, width: 1000, height: 640,
      alwaysOnTop: saver, autoHideMenuBar: true, backgroundColor: '#000000', title: 'Flip Clock'
    });
    win.setMenuBarVisibility(false);
    win.loadFile(path.join(__dirname, 'index.html'), { query: saver ? { saver: '1' } : {} });

    if (saver) {
      // Any key press or mouse movement ends the screensaver (clicks are handled in the page).
      const start = require('electron').screen.getCursorScreenPoint();
      const poll = setInterval(() => {
        const p = require('electron').screen.getCursorScreenPoint();
        if (Math.abs(p.x - start.x) + Math.abs(p.y - start.y) > 12) app.quit();
      }, 200);
      win.on('closed', () => clearInterval(poll));
      win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown') app.quit(); });
    } else {
      powerSaveBlocker.start('prevent-display-sleep'); // normal mode keeps the screen on
      win.webContents.on('before-input-event', (e, i) => {
        if (i.type === 'keyDown' && i.key === 'Escape') app.quit();
      });
    }
  });
  app.on('window-all-closed', () => app.quit());
}
