// Run from the repository root with Node 22+ and one or more local .nds paths.
// No ROM is written. Reference assertions for BB2 1.1.0 require review on layout changes.
const fs=require('node:fs');
if(process.argv.length<3)throw Error('Indica almeno un percorso .nds');
for(const v of process.argv.slice(2)){
let b=fs.readFileSync(v),u=i=>b.readUInt32LE(i),h=i=>b.readUInt16LE(i),fat=u(72),root=u(64),files={};
function dir(d,p){let x=root+8*d,i=root+u(x),id=h(x+4);while(b[i]){let t=b[i++],n=b.toString('ascii',i,i+(t&127));i+=t&127;if(t&128){dir(h(i)&4095,p+n+'/');i+=2}else files[p+n]=u(fat+8*id++)}}dir(0,'');
function narc(n){let a=files['a/'+n.split('').join('/')],z=a+16,k=u(z+8),m=z+u(z+4),base=m+u(m+4)+8;return Array.from({length:k},(_,j)=>b.subarray(base+u(z+12+8*j),base+u(z+16+8*j)))}
function decode(x){let z=x.length;if(!x.readUInt32LE(z-4)||x[z-5]<8||x[z-5]>11)return x;let end=z-(x.readUInt32LE(z-8)&0xffffff),i=z-x[z-5],j=z+x.readUInt32LE(z-4);if(j>4000000)return x;let a=Buffer.alloc(j);x.copy(a);while(i>end){let f=x[--i];for(let k=128;k&&i>end;k>>=1){if(k&f){let n=x[--i]*256+x[--i],l=(n>>12)+3,d=(n&4095)+3;while(l--){j--;a[j]=a[j+d]}}else a[--j]=x[--i]}}return a}
const assert=require('node:assert/strict');
const engine=fs.readFileSync(require('node:path').join(__dirname,'../boundless-black-2/randomizer.js'),'utf8').split('const el=id')[0];
const randomize=Function(engine+';return randomize')();
let all={"wild":true,"trainers":true,"types":true,"abilities":true,"stats":true,"moves":true,"held":true,"compat":true,"hm":true,"evo":true,"trade":true,"static":true,"starters":true,"field":true,"shops":true,"tm":true,"exclude":true,"shiny":512,"level":15,"wildLevel":5};
function run(opts,seed='abc'){return randomize(b.buffer,opts,seed,[])}
const names=Object.keys(all),orig=Buffer.from(b);
for(const key of names){
 if(key==='exclude')continue;
 run({[key]:all[key]});
 assert(!orig.equals(b),key);
 if(key==='compat'||key==='hm'){
 const p=narc('016');for(let x of p)if(x.length===76){
 const off=x.byteOffset;
 if(key==='compat'){assert.equal(x[51]&128,orig[off+51]&128);assert.equal(x[52],orig[off+52])}
 else assert.equal(x[51]&127,orig[off+51]&127);
 }}
 orig.copy(b);
}
const arm0=decode(orig.subarray(u(32),u(32)+u(44)));
function hash(){return require('crypto').createHash('sha256').update(b).digest('hex')}
run(all);
const arm1=decode(b.subarray(u(32),u(32)+u(44)));
assert.equal(arm1.length,arm0.length);
assert.equal(arm1[101872],128);
for(let i=0;i<arm0.length;i++)if(i!==101872&&(i<576644||i>=576828))assert.equal(arm0[i],arm1[i]);
const output=hash();orig.copy(b);run(all);assert.equal(output,hash());orig.copy(b);run(all,'altro-seed');assert.notEqual(output,hash());
orig.copy(b);b[12]=0;assert.throws(()=>run(all));console.log(v,'OK');
}

