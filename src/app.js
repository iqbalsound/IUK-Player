const $=s=>document.querySelector(s), el=(t,p={})=>Object.assign(document.createElement(t),p);
const HZ=[25,40,63,100,160,250,400,630,1000,1600,2500,4000,6300,10000,14000,18000];
const ctx=new AudioContext(), audio=new Audio(), src=ctx.createMediaElementSource(audio);
const eq=HZ.map(f=>new BiquadFilterNode(ctx,{type:'peaking',frequency:f,Q:1.8}));
const fader=ctx.createGain(), an=new AnalyserNode(ctx,{fftSize:8192,smoothingTimeConstant:.75});
const delay=new DelayNode(ctx,{maxDelayTime:1,delayTime:.3}), fb=new GainNode(ctx,{gain:.4}), wet=new GainNode(ctx,{gain:0});
const last=eq.reduce((a,b)=>(a.connect(b),b),src);
last.connect(fader).connect(an).connect(ctx.destination);
last.connect(delay).connect(wet).connect(fader);delay.connect(fb).connect(delay);
let list=JSON.parse(localStorage.list||'[]'), cur=-1, job=0, echo=false, fade=true, fading=false, viz=null, blob;

const fmt=s=>(s/60|0)+':'+String(s%60|0).padStart(2,'0');
function ramp(v,s){const g=fader.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+s)}
const fsec=()=>fade?+$('#fsec').value:.02;
function render(){
  localStorage.list=JSON.stringify(list);
  $('#list').replaceChildren(...list.map((t,i)=>el('li',{textContent:t.name,className:i==cur?'cur':'',onclick:()=>load(i)})));
}
async function load(i){
  if(!list.length)return;
  cur=(i+list.length)%list.length;render();
  const t=list[cur], mine=++job;audio.pause();
  $('#now').textContent=(t.url?'Fetching audio: ':'')+t.name;
  try{
    const data=await iuk.read(t.url?await iuk.ytAudio(t.url):t.path);
    if(mine!=job)return;
    URL.revokeObjectURL(blob);audio.src=blob=URL.createObjectURL(new Blob([data]));
    $('#now').textContent=t.name;fading=false;fader.gain.value=0;await ctx.resume();await audio.play();ramp(1,fsec());
  }catch(e){if(mine==job)$('#now').textContent='Could not play: '+e.message.slice(-200)}
}
let pauseTimer;
function play(){
  if(!audio.src)return load(Math.max(cur,0));
  clearTimeout(pauseTimer);
  if(audio.paused||fading){fading=false;ctx.resume();audio.play();ramp(1,fsec())}
  else{fading=true;ramp(0,fsec());pauseTimer=setTimeout(()=>{audio.pause();fading=false},fsec()*1000)}
}
async function open(pick=iuk.open){
  for(const p of await pick()){
    if(/\.(m3u8?|pls|json|xspf|asx|wax|wvx|wpl|zpl|smil|b4s|cue)$/i.test(p))list.push(...await iuk.playlist(p));
    else list.push({name:p.split(/[\\/]/).pop(),path:p});
  }
  render();
}
const openViz=m=>iuk.viz(m);
iuk.onViz(m=>$('#scope').style.display=m?'none':'');
iuk.onKey(k=>onKey({key:k,target:{},preventDefault(){}}));
const cycle=id=>{const s=$(id);s.selectedIndex=(s.selectedIndex+1)%s.length;s.onchange()};
const nudge=(id,d)=>{$(id).value=+$(id).value+d;$(id).oninput()};
// id: [title, key, icon path, action]
const A={
 open:['Open files or playlists','o','M3 6h6l2 2h10v11H3z',()=>open()],
 addlist:['Add playlist','a','M4 6h12M4 11h12M4 16h7M18 14v7M14.5 17.5h7',()=>open(iuk.openList)],
 prev:['Previous','p','M18 5 8 12l10 7zM5 5v14',()=>load(cur-1)],
 play:['Play / pause',' ','M5 4l10 8-10 8zM18 5v14M21 5v14',play],
 stop:['Stop','s','M6 6h12v12H6z',()=>{clearTimeout(pauseTimer);job++;audio.pause();audio.currentTime=0;fading=false}],
 next:['Next','n','M6 5l10 7-10 7zM19 5v14',()=>load(cur+1)],
 mute:['Mute','m','M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6',()=>{audio.muted=!audio.muted;mark('mute',audio.muted)}],
 echo:['Echo','e','M5 12h1M9 8q4 4 0 8M13 5q7 7 0 14',()=>{echo=!echo;wet.gain.value=echo?$('#wet').value:0;mark('echo',echo)}],
 fade:['Fading','f','M3 19 21 5v14z',()=>{fade=!fade;mark('fade',fade)}],
 detach:['Detach analyser','d','M10 4H4v16h16v-6M14 4h6v6M20 4l-9 9',()=>openViz('full')],
 bar:['Floating bar mode','b','M3 9h18v6H3zM7 12h2M12 12h5',()=>openViz('bar')],
 min:['Minimise','i','M5 19h14',()=>iuk.win('min')],
 max:['Maximise / restore','x','M5 5h14v14H5z',()=>iuk.win('max')],
 tray:['Minimise to tray','h','M4 20h16M12 4v11M7 11l5 5 5-5',()=>iuk.tray()],
 save:['Save playlist','w','M5 3h12l3 3v15H5zM8 3v6h8V3M8 21v-7h9v7',()=>iuk.save(list)],
 about:['About','','M12 3a9 9 0 1 0 .1 0M12 11v6M12 7v.5',()=>iuk.win('about')],
 quit:['Quit (Ctrl+Q)','','M12 3v9M7 6a8 8 0 1 0 10 0',()=>iuk.win('quit')],
 del:['Remove track','delete','M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',()=>{if(cur>=0){list.splice(cur,1);cur=-1;render()}}]
};
const mark=(id,v)=>$('#b_'+id).classList.toggle('on',v);
for(const [id,[title,key,d,fn]] of Object.entries(A))$('#bar').append(el('button',{id:'b_'+id,title:key?`${title} (${key==' '?'Space':key})`:title,ariaLabel:title,innerHTML:`<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`,onclick:e=>{fn();e.currentTarget.blur()}}));
mark('fade',true);
HZ.forEach((f,i)=>{
  const d=el('div'),r=el('input',{type:'range',min:-12,max:12,step:1,title:f+' Hz (double-click resets)'});
  r.value=localStorage['eq'+i]||0;r.oninput=()=>eq[i].gain.value=localStorage['eq'+i]=r.value;r.oninput();
  r.ondblclick=()=>{r.value=0;r.oninput()};d.append(r,el('div',{textContent:f<1000?f:f/1000+'k'}));$('#eq').append(d);
});
for(const [id,key,opts] of [['#theme','theme',['Teal','Ruby','Daylight','Violet']],['#skin','skin',['Rounded','Square','Pill','Compact']]]){
  const s=$(id);s.append(...opts.map(o=>el('option',{textContent:o})));s.value=localStorage[key]||opts[0];
  s.onchange=()=>document.documentElement.dataset[key]=localStorage[key]=s.value;s.onchange();
}
$('#vol').oninput=()=>audio.volume=$('#vol').value;$('#vol').oninput();
$('#wet').oninput=()=>{if(echo)wet.gain.value=$('#wet').value};
$('#delay').oninput=()=>delay.delayTime.value=$('#delay').value;
$('#seek').oninput=()=>{if(audio.duration)audio.currentTime=$('#seek').value/1000*audio.duration};
$('#yt').onkeydown=async e=>{
  if(e.key!='Enter')return;const box=e.target;$('#now').textContent='Reading link...';
  try{list.push(...await iuk.ytList(box.value.trim()));box.value='';render();$('#now').textContent='Added to playlist'}
  catch(x){$('#now').textContent=x.message.slice(-200)}
};
audio.ontimeupdate=()=>{
  if(!audio.duration)return;
  $('#seek').value=audio.currentTime/audio.duration*1000;$('#time').textContent=fmt(audio.currentTime)+' / '+fmt(audio.duration);
  if(fade&&!fading&&!audio.paused&&audio.duration-audio.currentTime<+$('#fsec').value){fading=true;ramp(0,audio.duration-audio.currentTime)}
};
audio.onended=()=>load(cur+1);
function onKey(e){
  if(e.target.matches?.('input:not([type=range]),select')||e.ctrlKey||e.altKey)return;
  const k=e.key.toLowerCase(), a=Object.values(A).find(x=>x[1]&&x[1]==k);
  const extra={arrowleft:()=>audio.currentTime-=5,arrowright:()=>audio.currentTime+=5,arrowup:()=>nudge('#vol',.05),arrowdown:()=>nudge('#vol',-.05),t:()=>cycle('#theme'),k:()=>cycle('#skin'),l:()=>$('#yt').focus(),c:()=>cycle('#color'),q:()=>{P.selectedIndex=(P.selectedIndex+1)%(P.length-1);P.onchange()}};
  const fn=a?a[3]:extra[k];if(fn){e.preventDefault();fn()}
}
addEventListener('keydown',onKey);
iuk.onCmd(c=>A[c][3]());

const COLORS={Theme:'',White:'#fff',Green:'#39ff14',Cyan:'#22d3ee',Blue:'#3b82f6',Yellow:'#fde047',Orange:'#fb923c',Red:'#ef4444',Pink:'#f472b6',Rainbow:''};
$('#color').append(...Object.keys(COLORS).map(o=>el('option',{textContent:o})));
$('#color').value=localStorage.color||'Theme';$('#color').onchange=()=>localStorage.color=$('#color').value;
const PRESETS={Flat:Array(16).fill(0),
 Rock:[5,5,4,3,1,-1,-2,-1,0,1,2,3,4,4,4,3],
 Pop:[-2,-1,0,1,3,4,4,3,1,0,-1,-1,0,1,1,1],
 Jazz:[3,3,2,2,1,-1,-1,0,1,1,2,2,3,3,3,2],
 Classical:[4,3,3,2,1,0,0,0,0,0,1,2,2,3,3,3],
 Dance:[6,7,6,4,1,0,-2,-3,-2,0,2,3,4,4,3,2],
 Vocal:[-4,-3,-2,-1,0,1,3,4,4,4,3,2,1,0,-1,-2],
 'Bass boost':[8,7,6,5,3,2,1,0,0,0,0,0,0,0,0,0],
 'Treble boost':[0,0,0,0,0,0,0,0,1,2,3,4,6,7,8,8]};
const sliders=[...document.querySelectorAll('#eq input')], P=$('#preset');
P.append(...[...Object.keys(PRESETS),'My preset','Custom'].map(o=>el('option',{textContent:o})));
P.value=localStorage.preset||'Flat';
P.onchange=()=>{
  localStorage.preset=P.value;
  const v=P.value=='My preset'?JSON.parse(localStorage.mine||'null'):PRESETS[P.value];
  if(v)sliders.forEach((r,i)=>{r.value=v[i];r.oninput()});
};
sliders.forEach(r=>r.addEventListener('input',()=>P.value=localStorage.preset='Custom'));
$('#keep').onclick=()=>{localStorage.mine=JSON.stringify(sliders.map(r=>+r.value));P.value=localStorage.preset='My preset'};

// 16-band LED analyser with falling peaks, drawn on main and detached canvases
const bins=new Uint8Array(an.frequencyBinCount), level=HZ.map(()=>0), peak=HZ.map(()=>0);
setInterval(()=>{
  an.getByteFrequencyData(bins);const hz=ctx.sampleRate/an.fftSize;
  HZ.forEach((f,i)=>{
    const lo=Math.floor(f/1.26/hz),v=Math.max(...bins.subarray(lo,Math.ceil(f*1.26/hz)+1))/255;
    level[i]=Math.max(v,level[i]*.85);peak[i]=Math.max(level[i],peak[i]-.008);
  });
  const css=getComputedStyle(document.documentElement),pick=$('#color').value;
  const f={level,peak,pick,a:COLORS[pick]||css.getPropertyValue('--a'),hot:css.getPropertyValue('--hot')};
  paint($('#scope'),f);iuk.frame(f);
},33);
render();
