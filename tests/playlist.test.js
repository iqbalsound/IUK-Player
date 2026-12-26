const test=require('node:test'),assert=require('assert'),os=require('os'),path=require('path'),p=require('../playlist');
for(const e of ['m3u','m3u8','pls','xspf','json'])test('round trip '+e,()=>{
  const f=path.join(os.tmpdir(),'iuk-test.'+e),song=path.join(os.tmpdir(),'a & b.mp3');
  p.write(f,[{name:'a',path:song},{name:'y',url:'https://youtu.be/x'}]);
  const r=p.read(f);assert.strictEqual(r[0].path,song);assert.strictEqual(r[1].url,'https://youtu.be/x');
});
