// Run from the repository root with Node 22+ and one or more local .nds paths.
// No ROM is written. Reference assertions for BB2 1.1.0 require review on layout changes.
const fs=require('node:fs');
if(process.argv.length<3)throw Error('Indica almeno un percorso .nds');
for(const v of process.argv.slice(2)){
let b=fs.readFileSync(v),u=i=>b.readUInt32LE(i),h=i=>b.readUInt16LE(i),fat=u(72),root=u(64),files={};
function dir(d,p){let x=root+8*d,i=root+u(x),id=h(x+4);while(b[i]){let t=b[i++],n=b.toString('ascii',i,i+(t&127));i+=t&127;if(t&128){dir(h(i)&4095,p+n+'/');i+=2}else files[p+n]=u(fat+8*id++)}}dir(0,'');
function narc(n){let a=files['a/'+n.split('').join('/')],z=a+16,k=u(z+8),m=z+u(z+4),base=m+u(m+4)+8;return Array.from({length:k},(_,j)=>b.subarray(base+u(z+12+8*j),base+u(z+16+8*j)))}
const assert=require('node:assert/strict');
const src=fs.readFileSync(require('path').join(__dirname,'../boundless-black-2/randomizer.js'),'utf8');
const run=Function(src.split('const el=id')[0]+';return randomize')();
let rare=new Set(JSON.parse(src.match(/const rare=new Set\((\[.*?\])\)/)[1]));
const p=narc('016'),a=narc('091'),t=narc('092'),w=narc('127'),orig=t.map(x=>Buffer.from(x)),wild=w.map(x=>Buffer.from(x));
const bst=(r,o)=>{const id=r.readUInt16LE(o+4),form=r.readUInt16LE(o+6),idx=p[id].readUInt16LE(28);return p[form&&idx?idx+form-1:id].slice(0,6).reduce((a,b)=>a+b,0)};
function test(limit,seed,extra={}){
  t.forEach((r,i)=>r.set(orig[i]));w.forEach((r,i)=>r.set(wild[i]));
  run(b.buffer,{trainers:'on',trainerBalance:String(limit),...extra},seed);
  let count=0,max=0;
  a.forEach((x,i)=>{for(let j=0;j<x[3];j++){
    const o=j*t[i].length/x[3],old=orig[i],r=t[i],score=bst(old,o),delta=Math.abs(score-bst(r,o))*100/score;
    if(limit){assert(delta<=limit);assert(!rare.has(r.readUInt16LE(o+4)))}
    assert.equal(r.readUInt16LE(o+2),old.readUInt16LE(o+2));
    max=Math.max(max,delta);count++;
  }});
  if(!extra.wild)assert(w.every((r,i)=>r.equals(wild[i])));
  assert(count>3700);if(!limit)assert(max>20);
  return Buffer.concat(t);
}
for(const limit of [0,5,10,15,20]){
 const r=test(limit,'abc');assert(r.equals(test(limit,'abc',{wild:'on',balance:'15'})));
 assert(!r.equals(test(limit,'altro')));console.log(v,limit,'OK');
}}
