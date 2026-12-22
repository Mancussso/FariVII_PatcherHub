// Test every species in every position; restores only the known modified records.
// No ROM is written to disk.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../boundless-black-2/randomizer.js'),'utf8');
const {randomize,STARTER_NAMES}=Function(src.split('const el=id')[0]+';return {randomize,STARTER_NAMES}')();
for(const file of process.argv.slice(2)){
 const b=fs.readFileSync(file),u=i=>b.readUInt32LE(i),h=i=>b.readUInt16LE(i),fat=u(72),root=u(64),files={};
 function dir(d,p){let x=root+8*d,i=root+u(x),id=h(x+4);while(b[i]){let t=b[i++],n=b.toString('ascii',i,i+(t&127));i+=t&127;if(t&128){dir(h(i)&4095,p+n+'/');i+=2}else files[p+n]=u(fat+8*id++)}}dir(0,'');
 function narc(n){let a=files['a/'+n.split('').join('/')],z=a+16,k=u(z+8),m=z+u(z+4),base=m+u(m+4)+8;return Array.from({length:k},(_,j)=>b.subarray(base+u(z+12+8*j),base+u(z+16+8*j)))}
 let ov=u(80);while(ov<u(80)+u(84)&&u(ov)!==316)ov+=32;
 assert(ov<u(80)+u(84));const entry=fat+8*u(ov+24),overlay=b.subarray(u(entry),u(entry+4));
 const script=narc('056')[854],boxes=narc('202'),msg=narc('003')[169],art=narc('004');
 const restore=[script,...boxes.slice(0,6),...boxes.slice(12,15),msg,overlay].map(x=>[x,Buffer.from(x)]);
 const names=Object.keys(STARTER_NAMES).map(Number);
 assert.equal(names.length,1025);
 let count=0;const failures=[];
 for(const id of names){
  for(let position=0;position<3;position++){
   restore.forEach(([dest,old])=>old.copy(dest));
   const picks=[1,4,7].filter(n=>n!==id).slice(0,2);picks.splice(position,0,id);
   const log=[];
   try{
    randomize(b.buffer,{starters:true,starterCustom:true,starterPick1:picks[0],starterPick2:picks[1],starterPick3:picks[2]},'lista',log);
    assert.deepEqual(log.filter(x=>x.startsWith('Starter ')).map(x=>Number(x.split(' → ')[1])),picks);
    const idx=id*20+(id>=751?45:0),pal=art[idx+18];
    for(let n=1;n<16;n++)assert.equal(boxes[position*2].readUInt16LE(40+2*n),pal.readUInt16LE(40+2*n));
    const base=msg.readUInt32LE(12),off=base+4+(37-position)*8,start=base+msg.readUInt32LE(off),len=msg.readUInt16LE(off+4);
    let key=msg.readUInt16LE(start+2*len-2)^65535,txt='';
    for(let j=len-1;j>=0;j--){txt=String.fromCharCode(msg.readUInt16LE(start+2*j)^key)+txt;key=(key>>>3|key<<13)&65535;}
    assert(txt.startsWith(STARTER_NAMES[id]+'\ufffe'),txt);
    count++;
   }catch(e){failures.push([id,position,e.message]);}
  }
  if(id%100===0)console.log(id,'tested',count,'failures',failures.length);
 }
 console.log(file,count,'combinazioni di specie/posizione starter OK');
 if(failures.length){console.error(failures);process.exitCode=1;}
}
