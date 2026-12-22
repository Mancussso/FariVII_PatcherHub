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
const rare=new Set(JSON.parse(src.match(/const rare=new Set\((\[.*?\])\)/)[1]));
const opt={theme:3,champion:true,rival:true,unique:true,partySize:4,trainerItems:true,normalOnly:true,finalAt:40,ivs:32,evs:86,trainers:true,starters:true};
const log=[];
run(b.buffer,opt,'abc',log);dir(0,'');
const m=narc('091'),teams=narc('092'),personal=narc('016'),e=narc('019');
const starterPicks=log.filter(x=>x.startsWith('Starter ')).map(x=>Number(x.split(' → ')[1]));
assert.equal(starterPicks.length,3);
const rivalChain=[starterPicks[1]],learn=narc('018');
for(let stage=1;stage<=2;stage++){
 const id=rivalChain[stage-1],row=e[id],next=[];
 for(let j=0;j+6<=row.length;j+=6){
  const to=row.readUInt16LE(j+4);
  if(row.readUInt16LE(j)&&to>0&&(to<=649||to>=710&&to<=1085)&&personal[to]?.length===76&&personal[to][0]&&learn[to]?.length>=8&&!rivalChain.includes(to))next.push(to);
 }
 rivalChain.push(next[0]||id);
}
const themed=new Map();let total=0,boss=0,finals=0;
for(let [i,x] of m.entries()){
 if(!x[3])continue;
 total++;
 const t=teams[i],width=t.length/x[3],ids=[];
 assert.equal(x[3],4);assert(x[0]&2);assert.equal(width,x[0]&1?18:10);
 const theme=log.find(s=>s.startsWith('Allenatore '+i+' · tipo '));
 const type=theme?'Normale Lotta Volante Veleno Terra Roccia Coleottero Spettro Acciaio Fuoco Acqua Erba Elettro Psico Ghiaccio Drago Buio Folletto'.split(' ').indexOf(theme.split('tipo ')[1]):-1;
 if(theme){boss++;assert(type>=0);if(x[1]>=78){if(themed.has(x[1]))assert.equal(themed.get(x[1]),type);themed.set(x[1],type)}}
 for(let j=0;j<x[3];j++){
  const o=width*j,id=t.readUInt16LE(o+4),lv=t.readUInt16LE(o+2);
  assert(id>0&&id<=1085);assert(!ids.includes(id),'duplicate '+i);ids.push(id);
  assert.equal(t[o],255);assert(t.readUInt16LE(o+8)>0);
  if(!theme&&![145,193].includes(x[1]))assert(!rare.has(id),'rare '+id);
  if(theme)assert([personal[id][6],personal[id][7]].includes(type),'type '+i);
  if(lv>=40&&x[1]!==145){finals++;assert(!e[id].some(Boolean),'stage '+i+' id '+id)}
 }
 if(i===161)assert.equal(ids[3],rivalChain[0]);if(i===588)assert.equal(ids[3],rivalChain[1]);if(i===368)assert.equal(ids[3],rivalChain[2]);
}
for(const t of teams.slice(1272))for(let j=0;j<4;j++){assert(t.subarray(j*16+2,j*16+8).every(v=>v===31));assert(t.subarray(j*16+8,j*16+14).every(v=>v===85))}
console.log(v,{total,boss,finals});
}

