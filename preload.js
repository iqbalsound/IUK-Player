const {contextBridge,ipcRenderer:i}=require('electron');
const api={tray:()=>i.send('tray'),
  viz:m=>i.send('viz',m),frame:f=>i.send('frame',f),act:c=>i.send('act',c),key:k=>i.send('key',k),
  onViz:f=>i.on('viz',(e,m)=>f(m)),onFrame:f=>i.on('frame',(e,d)=>f(d)),onKey:f=>i.on('key',(e,k)=>f(k)),win:a=>i.send('win',a),onCmd:f=>i.on('cmd',(e,c)=>f(c))};
for(const n of ['open','openList','read','playlist','save','ytList','ytAudio'])api[n]=a=>i.invoke(n,a);
contextBridge.exposeInMainWorld('iuk',api);
