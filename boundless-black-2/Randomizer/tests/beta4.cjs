const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../boundless-black-2/randomizer.js'),'utf8');
const run=Function(src.split('const el=id')[0]+';return {randomize,PRESETS,STARTER_NAMES}')();
for(const file of process.argv.slice(2)){
 const buf=fs.readFileSync(file),b=Buffer.from(buf),u=i=>b.readUInt32LE(i),h=i=>b.readUInt16LE(i);
 function narc(name){
  const fat=u(72),root=u(64),files={};
  function dir(d,p){let x=root+8*d,i=root+u(x),id=h(x+4);while(b[i]){let t=b[i++],n=b.toString('ascii',i,i+(t&127));i+=t&127;if(t&128){dir(h(i)&4095,p+n+'/');i+=2}else files[p+n]=u(fat+8*id++)}}dir(0,'');
  const a=files['a/'+name.split('').join('/')],z=a+16,k=u(z+8),m=z+u(z+4),base=m+u(m+4)+8;
  return Array.from({length:k},(_,j)=>b.subarray(base+u(z+12+8*j),base+u(z+16+8*j)));
 }
 function apply(options,seed='abc'){buf.copy(b);const log=[];const report=run.randomize(b.buffer,options,seed,log);return {log,report};}
 function pick(log){return log.filter(s=>s.startsWith('Starter ')).map(x=>+x.split(' → ')[1]);}
 const evos=narc('019').map(x=>Buffer.from(x)),original=narc('127').map(x=>Buffer.from(x)),p=narc('016').map(x=>Buffer.from(x));
 const next=id=>Array.from({length:7},(_,k)=>k*6).filter(j=>evos[id]?.readUInt16LE(j)).map(j=>evos[id].readUInt16LE(j+4)).filter(n=>n&&n!==id);
 const incoming=new Set(evos.flatMap((_,i)=>next(i)));
 const bst=id=>p[id&2047].subarray(0,6).reduce((a,c)=>a+c,0);
 const score=id=>{let base=p[id&2047],f=id>>11,idx=base.readUInt16LE(28);return f&&idx&&f<base[32]?bst(idx+f-1):bst(id)};
 for(const seed of ['abc','fari','19','altro','beta4']){
  const a=pick(apply({starters:true,starterBan:true,starterThree:true,starterBalanced:true},seed).log);
  assert.equal(new Set(a).size,3);
  assert(a.every(id=>!incoming.has(id)&&next(id).some(n=>next(n).length)));
  assert(Math.max(...a.map(bst))<=Math.min(...a.map(bst))*1.15);
  assert.deepEqual(a,pick(apply({starters:true,starterBan:true,starterThree:true,starterBalanced:true},seed).log));
  pick(apply({starters:true,starterPool:0},seed).log);
 }
 assert.deepEqual(pick(apply({starters:true,starterCustom:true,starterPick1:150,starterPick2:1,starterPick3:4}).log),[150,1,4]);
 assert.throws(()=>apply({starters:true,starterBan:true,starterCustom:true,starterPick1:150,starterPick2:1,starterPick3:4}));
 console.log('Starter OK: filtri, scelta leggendario, riproducibilità');
 for(const balance of [0,5,10,15,20]){
  const result=apply({wild:true,wildGlobal:true,balance});
  const mapping=new Map();
  narc('127').forEach((a,i)=>{for(let start=0;start<a.length;start+=232){let pos=start+8;[12,12,12,5,5,5,5].forEach((n,method)=>{for(let j=0;j<n;j++,pos+=4){
   const old=original[i].readUInt16LE(pos),v=a.readUInt16LE(pos);if(!original[i][start+method]||!old)continue;
   if(mapping.has(old&2047))assert.equal(v,mapping.get(old&2047));else mapping.set(old&2047,v);
   if(balance)assert(Math.abs(score(old)-score(v))*100<=score(old)*balance);
   assert.equal(a.readUInt16LE(pos+2),original[i].readUInt16LE(pos+2));
  }})}});
  console.log('Globale OK',balance,mapping.size);
 }
 const prog=apply({wild:true,wildProgressive:true});
 console.log('Progressione:',prog.report);
 let early=0,late=0;
 narc('127').forEach(a=>{for(let start=0;start<a.length;start+=232){let pos=start+8;[12,12,12,5,5,5,5].forEach((n,method)=>{for(let j=0;j<n;j++,pos+=4){
  const id=a.readUInt16LE(pos);if(!a[start+method]||!id)continue;
  if(a[pos+2]<20){assert(!incoming.has(id)&&next(id).length);early++}
  if(a[pos+2]>=40){assert(!next(id).length);late++}
 }})}});
 assert(early&&late);console.log('Progressione OK',early,late);
 for(const competitive of [{competitive:true},{competitive:true,trainers:true,trainerBalance:'15',partySize:4,theme:3,unique:true},{competitive:true,types:true,abilities:true,stats:true,moves:true}]){
  const result=apply(competitive),meta=narc('091'),teams=narc('092'),learn=narc('018'),moves=narc('021'),profiles=narc('016');
  let total=0;meta.forEach((m,i)=>{
   if(!m[3])return;
   assert.equal(m[0],3);assert.equal(teams[i].length,m[3]*18);
   for(let j=0;j<m[3];j++){
    const r=teams[i],o=j*18,id=r.readUInt16LE(o+4),form=r.readUInt16LE(o+6),lv=r.readUInt16LE(o+2),base=p[id],idx=base.readUInt16LE(28),profile=form&&idx&&form<base[32]?idx+form-1:id,source=learn[profile]?.length>4?learn[profile]:learn[id],legal=new Set();
    for(let k=0;k+4<=source.length;k+=4){if(source.readUInt16LE(k+2)<=lv)legal.add(source.readUInt16LE(k))}
    assert(r.readUInt16LE(o+8)>0);
    const ability=(r[o+1]>>4);assert(ability>=1&&ability<=3&&profiles[profile][23+ability]);
    const chosen=[10,12,14,16].map(k=>r.readUInt16LE(o+k)).filter(Boolean);
    assert(chosen.length>0&&chosen.every(m=>m<moves.length&&(legal.has(m)||m===33&&legal.size===0)));
    assert.equal(chosen.length,new Set(chosen).size);total++;
   }
  });console.log('Competitive OK',total,result.report);
 }
 for(const [name,opts] of Object.entries(run.PRESETS)){
  apply(opts);console.log('Preset OK',name);
 }
}
