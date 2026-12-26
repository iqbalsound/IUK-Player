// Linux only: the platform-independent yt-dlp build (Unlicense, with ISC/MIT parts).
const fs=require('fs');
if(process.platform==='linux')fetch('https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp').then(async r=>{
  if(!r.ok)throw new Error('yt-dlp download failed: '+r.status);
  fs.mkdirSync('bin',{recursive:true});
  fs.writeFileSync('bin/yt-dlp',Buffer.from(await r.arrayBuffer()),{mode:0o755});
}).catch(e=>{console.error(e.message);process.exit(1)});
