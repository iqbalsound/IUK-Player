const fs=require('fs'),path=require('path'),{fileURLToPath}=require('url');
const EXT=['m3u','m3u8','pls','json','xspf','asx','wax','wvx','wpl','zpl','smil','b4s','cue'];
const unxml=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(x?)([0-9a-f]+);/gi,(m,x,n)=>String.fromCodePoint(parseInt(n,x?16:10))).replace(/&amp;/g,'&');
function read(file){
  const t=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''),ext=path.extname(file).slice(1).toLowerCase();
  const all=re=>[...t.matchAll(re)].map(m=>m[1].trim());
  let items;
  if(ext==='json')return JSON.parse(t).filter(x=>x&&(x.path||x.url));
  if(ext==='m3u'||ext==='m3u8')items=t.split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&l[0]!=='#');
  else if(ext==='pls')items=all(/^File\d+=(.+)$/gim);
  else if(ext==='cue')items=all(/^\s*FILE\s+"(.+?)"/gim);
  else if(ext==='xspf')items=all(/<location>([^<]+)<\/location>/gi).map(unxml);
  else if(ext==='b4s')items=all(/Playstring="([^"]+)"/gi).map(unxml);
  else if(ext==='wpl'||ext==='zpl'||ext==='smil')items=all(/<(?:media|audio)\b[^>]*?\ssrc="([^"]+)"/gi).map(unxml);
  else items=all(/<ref\b[^>]*?href\s*=\s*"([^"]+)"/gi).map(unxml);
  return items.map(s=>{
    if(/^https?:/i.test(s))return {name:s,url:s};
    let p=s;
    try{
      if(/^file:\/\//i.test(p))p=fileURLToPath(p);
      else{p=p.replace(/^file:/i,'');if(ext==='xspf')p=decodeURIComponent(p)}
    }catch{}
    if(path.sep==='/')p=p.replace(/\\/g,'/');
    p=path.resolve(path.dirname(file),p);
    return {name:path.basename(p),path:p};
  });
}
function write(file,list){
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const loc=t=>t.url||t.path,ext=path.extname(file).toLowerCase();
  let out=JSON.stringify(list,null,1);
  if(ext==='.m3u'||ext==='.m3u8')out='#EXTM3U\n'+list.map(loc).join('\n');
  if(ext==='.pls')out='[playlist]\n'+list.map((t,i)=>`File${i+1}=${loc(t)}\nTitle${i+1}=${t.name}`).join('\n')+`\nNumberOfEntries=${list.length}\nVersion=2`;
  if(ext==='.xspf')out='<?xml version="1.0" encoding="UTF-8"?>\n<playlist version="1" xmlns="http://xspf.org/ns/0/"><trackList>\n'+list.map(t=>`<track><location>${esc(t.url||require('url').pathToFileURL(t.path).href)}</location><title>${esc(t.name)}</title></track>`).join('\n')+'\n</trackList></playlist>';
  fs.writeFileSync(file,out);
}
module.exports={EXT,read,write};
