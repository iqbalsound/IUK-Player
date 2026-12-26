// 16 segmented bars with falling peaks
function paint(c,f){
  const g=c.getContext('2d'),w=c.width/16,h=c.height/24;g.clearRect(0,0,c.width,c.height);
  f.level.forEach((v,i)=>{
    for(let s=0;s<24;s++){g.fillStyle=f.pick=='Rainbow'?`hsl(${i*21},90%,55%)`:s>18?f.hot:f.a;g.globalAlpha=s<v*24?1:.1;g.fillRect(i*w+3,c.height-(s+1)*h+1,w-6,h-2)}
    g.globalAlpha=1;g.fillStyle=f.hot;g.fillRect(i*w+3,c.height*(1-f.peak[i]),w-6,3);
  });
}
