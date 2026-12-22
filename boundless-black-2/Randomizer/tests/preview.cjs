const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const js=fs.readFileSync(path.join(__dirname,'../boundless-black-2/randomizer.js'),'utf8');
const {openPreviewRom,STARTER_NAMES}=Function(js.split('const el=id')[0]+';return {openPreviewRom,STARTER_NAMES}')();
(async()=>{
 for(const file of process.argv.slice(2)){
  // Slice only the small requested regions directly from the file.
  const fd=fs.openSync(file,'r'),size=fs.fstatSync(fd).size;
  const blob={size,slice:(start,end)=>({arrayBuffer:async()=>{const r=new Uint8Array(end-start);assert.equal(fs.readSync(fd,r,0,r.length,start),r.length);return r.buffer}})};
  try{
   const get=await openPreviewRom(blob);let count=0;
   for(const id of Object.keys(STARTER_NAMES).map(Number)){
    const p=await get(id);assert.equal(p.rgba.length,96*96*4);assert(p.rgba.some((v,i)=>i%4===3&&v===255));assert.equal(p.stats.length,6);assert(p.stats[0]>0);assert(p.types.every(t=>t<18));count++;
   }
   console.log('Anteprime locali OK',count);
  }finally{fs.closeSync(fd)}
 }
})().catch(e=>{console.error(e);process.exit(1)});
