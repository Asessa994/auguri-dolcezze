const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(__dirname+'/../index.html','utf8').match(/class PageMotion \{[\s\S]*?(?=const PaperTexture)/)[0]+';this.PageMotion=PageMotion;',ctx);const M=ctx.PageMotion;
function settled(m,now=0){for(let i=0;i<300&&m.busy;i++){now+=40;m.tick(now);for(let n=1;n<m.count;n++)assert(m.value(n)<=m.value(n-1),'Leaves cannot cross');}assert.equal(m.busy,false);return now;}
let m=new M(6);m.request(4,0);let now=settled(m);assert.equal(m.pos,4);
m.request(0,now);now=settled(m,now);assert.equal(m.pos,0);
m.request(4,now);m.tick(now+=200);assert.equal(m.active.i,0);m.request(0,now);now=settled(m,now);assert.equal(m.pos,0,'Closing during a turn returns to cover');
assert(m.begin(1,now));m.move(.6);m.release(1,now,true);now=settled(m,now);assert.equal(m.pos,0,'Cancellation restores the original side');
assert(m.begin(1,now));m.move(.7);m.release(1,now);now=settled(m,now);assert.equal(m.pos,1);
for(let i=0;i<5;i++){m.request(4,now);now=settled(m,now);m.request(0,now);now=settled(m,now);assert.equal(m.pos,0);}
m.request(6,now);now=settled(m,now);assert.equal(m.pos,6);m.reset();assert.equal(m.pos,0);assert.equal(m.active,null);
console.log('Motion: forward/back, queued requests, reversal, cancellation, five close/reopen cycles, invariants and reset passed.');
