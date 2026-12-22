// Run from the repository root with Node 22+ and one or more local .nds paths.
// No ROM is written. Reference assertions for BB2 1.1.0 require review on layout changes.
const fs=require('node:fs');
if(process.argv.length<3)throw Error('Indica almeno un percorso .nds');
for(const v of process.argv.slice(2)){
let b=fs.readFileSync(v),u=i=>b.readUInt32LE(i),h=i=>b.readUInt16LE(i),fat=u(72),root=u(64),files={};
function dir(d,p){let x=root+8*d,i=root+u(x),id=h(x+4);while(b[i]){let t=b[i++],n=b.toString('ascii',i,i+(t&127));i+=t&127;if(t&128){dir(h(i)&4095,p+n+'/');i+=2}else files[p+n]=u(fat+8*id++)}}dir(0,'');
function narc(n){let a=files['a/'+n.split('').join('/')],z=a+16,k=u(z+8),m=z+u(z+4),base=m+u(m+4)+8;return Array.from({length:k},(_,j)=>b.subarray(base+u(z+12+8*j),base+u(z+16+8*j)))}
const run=Function(fs.readFileSync(require('path').join(__dirname,'../boundless-black-2/randomizer.js'),'utf8').split('const el=id')[0]+';return randomize')();
let p=narc('016'),w=narc('127'),orig=w.map(x=>Buffer.from(x));
const bst=n=>{let base=p[n&2047],form=n>>11,index=base.readUInt16LE(28);return (form&&index&&form<base[32]?p[index+form-1]:base).subarray(0,6).reduce((a,b)=>a+b,0)};
let rare=new Set(JSON.parse(fs.readFileSync(require('path').join(__dirname,'../boundless-black-2/randomizer.js'),'utf8').match(/const rare=new Set\((\[.*?\])\)/)[1]));
for(let balance of [0,5,10,15,20]){
let max=0,tot=0,count=0;
for(let seed of ['abc','fari','19']){
w.forEach((a,i)=>a.set(orig[i]));run(b.buffer,{wild:'on',balance:String(balance)},seed);
w.forEach((a,i)=>{for(let j=8;j<a.length;j+=4){
if(j%232<8)continue;
let before=orig[i].readUInt16LE(j),after=a.readUInt16LE(j);
if(a.readUInt16LE(j+2)!==orig[i].readUInt16LE(j+2))throw Error('level');
if(before===after)continue;
let delta=100*Math.abs(bst(after)-bst(before))/bst(before);
if(balance&&(delta>balance||rare.has(after&2047)))throw Error('range');
if(bst(before)===300)count++;tot++;max=Math.max(max,delta)
}})}
console.log(v,balance,tot,max.toFixed(2),count)}
}

