const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../boundless-black-2/randomizer.js'),'utf8');
const {randomize,PRESETS,STARTER_NAMES}=Function(src.split('const el=id')[0]+';return {randomize,PRESETS,STARTER_NAMES}')();
const rare=new Set(JSON.parse(src.match(/const rare=new Set\((\[.*?\])\)/)[1]));
for(const file of process.argv.slice(2)){
 const orig=fs.readFileSync(file),b=Buffer.from(orig),u=i=>b.readUInt32LE(i),h=i=>b.readUInt16LE(i);
 function narc(n){
  const fat=u(72),root=u(64),files={};
  function dir(d,p){let x=root+8*d,i=root+u(x),id=h(x+4);while(b[i]){let t=b[i++],n=b.toString('ascii',i,i+(t&127));i+=t&127;if(t&128){dir(h(i)&4095,p+n+'/');i+=2}else files[p+n]=u(fat+8*id++)}}dir(0,'');
  const a=files['a/'+n.split('').join('/')],z=a+16,k=u(z+8),m=z+u(z+4),base=m+u(m+4)+8;
  return Array.from({length:k},(_,j)=>b.subarray(base+u(z+12+8*j),base+u(z+16+8*j)));
 }
 const oldP=narc('016').map(r=>Buffer.from(r)),oldM=narc('021').map(r=>Buffer.from(r)),oldE=narc('019').map(r=>Buffer.from(r)),oldMeta=narc('091').map(r=>Buffer.from(r)),oldTeams=narc('092').map(r=>Buffer.from(r)),oldW=narc('127').map(r=>Buffer.from(r));
 const ids=Object.keys(STARTER_NAMES).map(Number),idSet=new Set(ids),next=(r)=>Array.from({length:7},(_,i)=>i*6).filter(j=>r.readUInt16LE(j)).map(j=>r.readUInt16LE(j+4));
 const incoming=new Set(ids.flatMap(i=>next(oldE[i]).map(x=>x&2047)));
 const bst=(id,form=0)=>{let p=oldP[id],idx=p.readUInt16LE(28);if(form&&idx&&form<p[32])p=oldP[idx+form-1];return p.subarray(0,6).reduce((a,c)=>a+c,0)};
 function apply(opts,seed='beta6'){orig.copy(b);const log=[];const report=randomize(b.buffer,opts,seed,log);return {log,report};}
 function slots(w,fn){w.forEach((area,i)=>{for(let start=0;start<area.length;start+=232){let pos=start+8;[12,12,12,5,5,5,5].forEach((size,method)=>{for(let j=0;j<size;j++,pos+=4)if(area[start+method]&&area.readUInt16LE(pos))fn(area.readUInt16LE(pos),method,i,pos)})}});}
 function trainers(fn){const meta=narc('091'),teams=narc('092');meta.forEach((m,i)=>{if(!m[3])return;const w=teams[i].length/m[3];assert([8,10,16,18].includes(w));for(let j=0;j<m[3];j++)fn(teams[i].readUInt16LE(j*w+4),m,i,j,w,teams[i])});}
 // Full pool, known forms, and scarcity rules.
 apply({wild:true,wildAll:true,wildForms:true});let species=new Set(),forms=0;slots(narc('127'),v=>{const id=v&2047;assert(idSet.has(id));species.add(id);if(v>>11){assert((v>>11)<oldP[id][32]);forms++;}});assert(species.size>900&&forms>0);console.log('Full wild pool',species.size, 'forms',forms);
 apply({wild:true,wildLegend:100});slots(narc('127'),v=>assert(rare.has(v&2047)));
 apply({wild:true,wildLegend:20});let total=0,leg=0;slots(narc('127'),v=>{total++;if(rare.has(v&2047))leg++;});assert(leg/total>.17&&leg/total<.23);console.log('Legend quota',leg,total);
 apply({wild:true,wildTheme:true,wildAll:true});let water=0;slots(narc('127'),(v,method)=>{if(method>=3){assert(oldP[v&2047].subarray(6,8).includes(10));water++;}});assert(water);console.log('Aquatic theme',water);
 for(const key of ['legendary','monotype','little']){
  const {log}=apply(PRESETS[key]);
  const filter=id=>key==='legendary'?rare.has(id):key==='monotype'?oldP[id].subarray(6,8).includes(9):!rare.has(id)&&!incoming.has(id)&&next(oldE[id]).length>0;
  slots(narc('127'),v=>assert(filter(v&2047),'wild '+v));
  trainers(id=>assert(filter(id),'trainer '+id));
  log.filter(s=>s.startsWith('Starter ')).forEach(s=>assert(filter(Number(s.split(' → ')[1])),'starter'));
  console.log('Challenge verified',key);
 }
 apply({bossLevel:25,bossSize:6,bossAce:true,gymType112:10,partyProgressive:true});
 let bosses=0,other=0;const m=narc('091'),t=narc('092');
 m.forEach((x,i)=>{if(!x[3])return;const old=oldMeta[i],ow=oldTeams[i].length/old[3],w=t[i].length/x[3],gym=(x[1]>=112&&x[1]<=119)||[823,844,846,868,869].includes(i),boss=gym||x[1]>=78&&x[1]<=81||x[1]===193;
  if(boss){assert.equal(x[3],6);const levels=[],scores=[];for(let j=0;j<x[3];j++){levels.push(t[i].readUInt16LE(j*w+2));scores.push(bst(t[i].readUInt16LE(j*w+4),t[i].readUInt16LE(j*w+6)));if(x[1]===112)assert(oldP[t[i].readUInt16LE(j*w+4)].subarray(6,8).includes(9));}assert.equal(scores.at(-1),Math.max(...scores));const valid=Array.from({length:old[3]},(_,j)=>Math.min(100,Math.round(oldTeams[i].readUInt16LE(j*ow+2)*1.25)));assert(levels.every(v=>valid.includes(v)));bosses++;}
  else{assert(x[3]>=old[3]);other++;}
 });console.log('Boss and progression',bosses,other);
 apply({bossCompetitive:true});
 const bm=narc('091'),bt=narc('092');let exclusive=0;bm.forEach((x,i)=>{if(!x[3])return;const boss=(x[1]>=112&&x[1]<=119)||[823,844,846,868,869].includes(i)||x[1]>=78&&x[1]<=81||x[1]===193;if(boss){assert.equal(x[0],3);exclusive++;}else{assert(x.equals(oldMeta[i]));assert(bt[i].equals(oldTeams[i]));}});assert(exclusive);console.log('Boss competitivi esclusivi',exclusive);
 const result=apply({evoAll:true,evoBst:true,trade:true});
 const e=narc('019'),vis=new Set(),stack=new Set(),changed=[];
 function visit(id){if(stack.has(id))throw Error('cycle '+id);if(vis.has(id))return;stack.add(id);for(const n of next(e[id]))if(idSet.has(n&2047))visit(n&2047);stack.delete(id);vis.add(id);}
 for(const id of ids){visit(id);for(let j=0;j<42;j+=6){const old=oldE[id].readUInt16LE(j+4),v=e[id].readUInt16LE(j+4);if(old!==v){assert(bst(v)>bst(id));assert.equal(oldP[v][21],oldP[id][21]);changed.push(v);}if(old>>11)assert.equal(v,old);}}
 assert(changed.length>100);console.log('Evolutions',changed.length,result.report);
 apply({catchMin:120,expCurve:5,abilitySafe:true,bstScale:25,movePower:true,moveAccuracy:true,movePP:true,moveType:true});
 const p=narc('016'),moves=narc('021');for(const id of ids){assert(p[id][8]>=120);assert.equal(p[id][21],4);assert(![...p[id].subarray(24,27)].some(n=>[54,112,129].includes(n)));assert(p[id][0]===Math.min(255,oldP[id][0]===1?1:Math.round(oldP[id][0]*1.25)));}
 oldM.forEach((m,i)=>{if(!i||!m[5])return;if(m[2]===0||m[3]<10)assert.equal(moves[i][3],m[3]);if(m[4]===0||m[4]===101)assert.equal(moves[i][4],m[4]);});
 assert(moves.some((r,i)=>!r.equals(oldM[i])));console.log('Personal and moves OK');
 const {log}=apply({starters:true,starterStab:true,starterAttack:true,moveType:true});
 const selected=log.filter(x=>x.startsWith('Starter ')).map(x=>Number(x.split(' → ')[1]));const l=narc('018'),md=narc('021');
 for(const id of selected){const row=l[id],types=oldP[id].subarray(6,8);assert(Array.from({length:row.length/4-1},(_,i)=>i*4).some(j=>row.readUInt16LE(j+2)<=5&&types.includes(md[row.readUInt16LE(j)][0])&&md[row.readUInt16LE(j)][3]>=20&&md[row.readUInt16LE(j)][2]));}
 console.log('Starter STAB OK',selected);
}
