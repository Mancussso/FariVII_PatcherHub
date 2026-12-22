const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../boundless-black-2/randomizer.js'),'utf8');
const {randomize,PRESETS,STARTER_NAMES,generationOf,configurationError}=Function(src.split('const el=id')[0]+';return {randomize,PRESETS,STARTER_NAMES,generationOf,configurationError}')();
const ids=Object.keys(STARTER_NAMES).map(Number);
assert.deepEqual(Array.from({length:9},(_,i)=>ids.filter(n=>generationOf(n)===i+1).length),[151,100,135,107,156,72,88,96,120]);
assert.equal(generationOf(710),6);assert.equal(generationOf(979),7);assert.equal(generationOf(1010),9);assert.equal(generationOf(1085),9);
for(const file of process.argv.slice(2)){
 const orig=fs.readFileSync(file),b=Buffer.from(orig),u=i=>b.readUInt32LE(i),h=i=>b.readUInt16LE(i);
 function narc(n){
  const fat=u(72),root=u(64),files={};
  function dir(d,p){let x=root+8*d,i=root+u(x),id=h(x+4);while(b[i]){let t=b[i++],n=b.toString('ascii',i,i+(t&127));i+=t&127;if(t&128){dir(h(i)&4095,p+n+'/');i+=2}else files[p+n]=u(fat+8*id++)}}dir(0,'');
  const a=files['a/'+n.split('').join('/')],z=a+16,k=u(z+8),m=z+u(z+4),base=m+u(m+4)+8;
  return Array.from({length:k},(_,j)=>b.subarray(base+u(z+12+8*j),base+u(z+16+8*j)));
 }
 const p=narc('016').map(r=>Buffer.from(r)),e=narc('019').map(r=>Buffer.from(r)),oldW=narc('127').map(r=>Buffer.from(r)),oldMeta=narc('091').map(r=>Buffer.from(r)),oldT=narc('092').map(r=>Buffer.from(r));
 const bst=id=>p[id].subarray(0,6).reduce((a,c)=>a+c,0);
 function apply(opts,seed='beta7'){orig.copy(b);const log=[];const report=randomize(b.buffer,opts,seed,log);return {log,report};}
 function slots(w,fn){w.forEach((area,i)=>{for(let start=0;start<area.length;start+=232){let pos=start+8;[12,12,12,5,5,5,5].forEach((size,method)=>{for(let j=0;j<size;j++,pos+=4)if(area[start+method]&&area.readUInt16LE(pos))fn(area.readUInt16LE(pos),area[pos+2],area[pos+3])})}});}
 function trainers(fn){const meta=narc('091'),teams=narc('092');meta.forEach((m,i)=>{if(!m[3])return;const w=teams[i].length/m[3];for(let j=0;j<m[3];j++)fn(teams[i].readUInt16LE(j*w+4),m,i,j,w,teams[i])});}
 function assertPool(log,filter){slots(narc('127'),id=>assert(filter(id&2047),'wild '+id));trainers(id=>assert(filter(id),'trainer '+id));log.filter(s=>s.startsWith('Starter ')).forEach(s=>assert(filter(Number(s.split(' → ')[1])),'starter'));}
 for(let n=1;n<=9;n++){const {log}=apply({generation:n,wild:true,trainers:true,starters:true});assertPool(log,id=>generationOf(id)===n);}
 console.log('Generazioni 1–9 OK');
 assertPool(apply({wild:true,trainers:true,starters:true,bstMin:350,bstMax:450}).log,id=>bst(id)>=350&&bst(id)<=450);
 assertPool(apply(PRESETS.lowbst).log,id=>bst(id)<=400);
 assertPool(apply(PRESETS.evolved).log,id=>!Array.from({length:7},(_,i)=>e[id].readUInt16LE(i*6)).some(Boolean));
 assertPool(apply(PRESETS.regional).log,id=>generationOf(id)===9);console.log('BST e Challenge OK');
 apply({wild:true,generation:2});assert(narc('091').every((r,i)=>r.equals(oldMeta[i])));assert(narc('092').every((r,i)=>r.equals(oldT[i])));
 apply({wildMin:20,wildMax:30,trainerMin:40,trainerMax:45,bossLevel:50});slots(narc('127'),(id,lo,hi)=>assert(lo>=20&&hi<=30&&lo<=hi));trainers((id,m,i,j,w,t)=>{const lv=t.readUInt16LE(j*w+2);assert(lv>=40&&lv<=45);});console.log('Limiti livelli OK');
 apply({tmAll:true});const tm=narc('016');for(const id of ids){assert(tm[id].subarray(40,51).every(v=>v===255));assert.equal(tm[id][51]&127,127);assert.equal(tm[id][51]&128,p[id][51]&128);assert.equal(tm[id][52],p[id][52]);}
 apply({evoLevel:5});const ee=narc('019');let count=0;for(const id of ids)for(let j=0;j<42;j+=6){assert.equal(e[id].readUInt16LE(j),ee[id].readUInt16LE(j));assert.equal(e[id].readUInt16LE(j+4),ee[id].readUInt16LE(j+4));const a=e[id].readUInt16LE(j+2),c=ee[id].readUInt16LE(j+2);if(e[id].readUInt16LE(j)===4&&a>=2&&a<=100){assert(Math.abs(a-c)<=5&&c>=2&&c<=100);if(a!==c)count++;}else assert.equal(a,c);}
 assert(count>200);console.log('MT ed evoluzioni',count);
 apply({hiddenOnly:true,uniqueItems:true});const seen=new Map();let hidden=0;trainers((id,m,i,j,w,t)=>{const o=j*w,form=t.readUInt16LE(o+6),base=p[id],idx=base.readUInt16LE(28),profile=form&&idx&&form<base[32]?p[idx+form-1]:base;if(profile[26]){assert.equal(t[o+1]>>4,3);hidden++;}assert(m[0]&2);const item=t.readUInt16LE(o+8);assert(item);if(!seen.has(i))seen.set(i,new Set());assert(!seen.get(i).has(item));seen.get(i).add(item);});assert(hidden>1000);console.log('Strumenti unici e slot nascosti',hidden);
 apply(PRESETS.shiny);assert.notDeepEqual(b.subarray(u(32),u(32)+u(44)),orig.subarray(u(32),u(32)+u(44)));
 for(const o of [{bstMin:500,bstMax:400},{wildMin:50,wildMax:20},{trainerMin:60,trainerMax:40},{hiddenOnly:true,abilities:true},{generation:9,rival:true},{generation:9,starters:true,starterCustom:true,starterPick1:1,starterPick2:4,starterPick3:7}])assert(configurationError(o));
 console.log('Preflight OK');
}
