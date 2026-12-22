const { app, BrowserWindow } = require('electron');
const path = require('path');
function createWindow(){
  const win = new BrowserWindow({
    width:1060, height:820, minWidth:800, minHeight:640,
    backgroundColor:'#000000', autoHideMenuBar:true,
    webPreferences:{ nodeIntegration:false, contextIsolation:true }
  });
  win.loadFile('index.html');
}
app.whenReady().then(()=>{
  createWindow();
  app.on('activate',()=>{ if(BrowserWindow.getAllWindows().length===0) createWindow(); });
});
app.on('window-all-closed',()=>{ if(process.platform!=='darwin') app.quit(); });
