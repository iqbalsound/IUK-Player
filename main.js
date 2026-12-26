const {app,BrowserWindow,ipcMain,dialog,shell,net,Tray,Menu,nativeImage}=require('electron');
const fs=require('fs'),path=require('path'),{execFile}=require('child_process');
const playlists=require('./playlist');
const send=(w,...a)=>{if(w&&!w.isDestroyed())w.webContents.send(...a)};
let win,viz=null,vizMode,tray,quitting=false;
if(!app.requestSingleInstanceLock())app.exit();
app.on('second-instance',()=>show());
app.on('before-quit',()=>quitting=true);
const icon=path.join(__dirname,'build/icon.png');
const AUDIO=['mp3','wav','ogg','oga','opus','flac','m4a','aac','webm','mp4','weba'];
const all=()=>BrowserWindow.getAllWindows();
const toTray=()=>all().forEach(w=>w.hide()), show=()=>{all().forEach(w=>{if(w.isMinimized())w.restore();w.show()});win.focus()};
app.whenReady().then(()=>{
  win=new BrowserWindow({width:980,height:860,minWidth:700,minHeight:500,icon,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.js'),backgroundThrottling:false}});
  win.loadFile('src/index.html');
  win.on('close',e=>{if(!quitting){e.preventDefault();toTray()}});
  win.on('closed',()=>app.quit());
  tray=new Tray(nativeImage.createFromPath(icon).resize({width:32,height:32}));tray.setToolTip('IUK-Player');tray.on('click',show);
  const cmd=c=>()=>send(win,'cmd',c);
  tray.setContextMenu(Menu.buildFromTemplate([{label:'Restore',click:show},{label:'Minimise to tray',click:toTray},{label:'Play / Pause',click:cmd('play')},{label:'Next',click:cmd('next')},{label:'Previous',click:cmd('prev')},{label:'Quit',click:()=>app.quit()}]));
});
ipcMain.on('tray',toTray);
ipcMain.on('viz',(e,mode)=>{
  const dock=!mode||(viz&&vizMode===mode);
  if(viz){viz.destroy();viz=null}
  if(dock){send(win,'viz',null);return show()}
  const bar=mode==='bar';vizMode=mode;
  viz=new BrowserWindow({width:760,height:bar?130:340,frame:!bar,alwaysOnTop:bar,icon,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.js'),backgroundThrottling:false}});
  const w=viz;w.on('closed',()=>{if(viz===w)viz=null});
  viz.loadFile('src/viz.html');
  viz.on('close',ev=>{if(!quitting){ev.preventDefault();viz.hide()}});
  send(win,'viz',mode);
  if(bar)win.hide();
});
ipcMain.on('frame',(e,f)=>{send(viz,'frame',f)});
ipcMain.on('act',(e,c)=>send(win,'cmd',c));
ipcMain.on('key',(e,k)=>send(win,'key',k));
ipcMain.on('win',(e,a)=>{if(a==='about')about();else if(a==='quit'){quitting=true;app.quit()}else if(a==='min')win.minimize();else if(a==='max')win.isMaximized()?win.unmaximize():win.maximize();else if(a==='hide')win.hide();else show()});
ipcMain.handle('open',async()=>(await dialog.showOpenDialog(win,{properties:['openFile','multiSelections'],filters:[{name:'Audio and playlists',extensions:[...AUDIO,...playlists.EXT]}]})).filePaths);
ipcMain.handle('read',(e,p)=>fs.promises.readFile(p));
ipcMain.handle('playlist',(e,p)=>playlists.read(p));
ipcMain.handle('openList',async()=>(await dialog.showOpenDialog(win,{properties:['openFile','multiSelections'],filters:[{name:'Playlists',extensions:playlists.EXT}]})).filePaths);
ipcMain.handle('save',async(e,list)=>{
  const {filePath}=await dialog.showSaveDialog(win,{defaultPath:'playlist.m3u8',filters:['m3u8','m3u','pls','xspf','json'].map(x=>({name:x.toUpperCase(),extensions:[x]}))});
  if(filePath)playlists.write(filePath,list);
});
async function about(){
  const {response}=await dialog.showMessageBox(win,{title:'About IUK-Player',message:'IUK-Player '+app.getVersion(),
    detail:'Iqbal Uddin Khan\nAssistant Professor, DIT, FEST, HU\niqbalsound@yahoo.com\n\nMIT License',buttons:['Close','LinkedIn','GitHub'],cancelId:0});
  if(response)shell.openExternal(['https://www.linkedin.com/in/iqbaluddinkhan/','https://github.com/iqbalsound'][response-1]);
}
// Linux ships the Unlicense zipimport build (needs python3). The Windows exe is GPLv3+, so it is not redistributed: fetched on first use.
async function tool(){
  if(process.platform!=='win32')return ['python3',[path.join(app.isPackaged?process.resourcesPath:__dirname,'bin','yt-dlp')]];
  const exe=path.join(app.getPath('userData'),'bin','yt-dlp.exe');
  if(!fs.existsSync(exe)){
    const r=await net.fetch('https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe');
    if(!r.ok)throw new Error('yt-dlp download failed: '+r.status);
    fs.mkdirSync(path.dirname(exe),{recursive:true});
    fs.writeFileSync(exe+'.part',Buffer.from(await r.arrayBuffer()));fs.renameSync(exe+'.part',exe);
  }
  return [exe,[]];
}
async function ytdlp(args){
  const [cmd,pre]=await tool();
  return new Promise((ok,no)=>execFile(cmd,[...pre,'--js-runtimes','node:'+process.execPath,...args],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},maxBuffer:5e7},(err,out,se)=>err?no(new Error(se||err.message)):ok(out)));
}
const isYT=u=>/^https:\/\/((www|m|music)\.)?(youtube\.com|youtu\.be)\//.test(u);
ipcMain.handle('ytList',async(e,u)=>{
  if(!isYT(u))throw new Error('Not a YouTube https link');
  const j=JSON.parse(await ytdlp(['--flat-playlist','-J','--',u]));
  return (j.entries||[j]).map(v=>({name:v.title||v.id,url:'https://www.youtube.com/watch?v='+v.id}));
});
ipcMain.handle('ytAudio',async(e,u)=>{
  if(!isYT(u))throw new Error('Not a YouTube https link');
  const out=path.join(app.getPath('userData'),'yt','%(id)s.%(ext)s');
  const r=await ytdlp(['--no-playlist','-f','bestaudio','-o',out,'--print','after_move:filepath','--no-simulate','--',u]);
  return r.trim().split('\n').pop();
});
