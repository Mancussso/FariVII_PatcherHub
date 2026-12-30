'use strict';
async function readSlice(file,start,end){
 for(let attempt=0;;attempt++){
  try{
   const bytes=await file.slice(start,end).arrayBuffer();
   if(bytes.byteLength!==Math.min(end,file.size)-start)throw Error('Lettura parziale');
   return bytes
  }catch(e){
   if(attempt>=5)throw Error('Lettura interrotta. Assicurati che il file sia scaricato sul dispositivo, poi selezionalo di nuovo.');
   await new Promise(resolve=>setTimeout(resolve,30*(attempt+1)))
  }
 }
}

const block=262144, table=new Uint32Array(256);
for(let i=0;i<256;i++){
 let n=i;
 for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);
 table[i]=n;
}
function crc(c,data,len=data.length){
 for(let i=0;i<len;i++)c=(c>>>8)^table[(c^data[i])&255];
 return c;
}
let last=0;
function progress(label,n,total){
 if(n!==total && Date.now()-last<200)return;
 last=Date.now();
 postMessage({label,percent:Math.floor(n*100/total)});
}
function write(file,data,at){
 if(file.write(data,{at})!==data.length)throw Error('Scrittura incompleta. Controlla lo spazio disponibile.');
}
function read(file,data,at){
 if(file.read(data,{at})!==data.length)throw Error('Lettura incompleta. Riprova dalla ROM originale.');
}
async function download(info,urls,file){
 for(const url of urls){
  try{
   const response=await fetch(url,{cache:'no-store'});
   if(!response.ok||!response.body)continue;
   const stream=response.body.getReader();
   let pos=0;
   for(;;){
    const {value,done}=await stream.read();
    if(done)break;
    if(pos+value.length>info.size){await stream.cancel();throw Error()}
    write(file,value,pos);pos+=value.length;
    progress('Download della patch',pos,info.size);
   }
   if(pos===info.size)return;
  }catch(e){if(e.name==='QuotaExceededError')throw e}
 }
 throw Error('Download della patch non riuscito. Controlla la connessione e riprova.');
}
function cache(file,size,count){
 const pages=new Map();
 return pos=>{
  if(pos<0||pos>=size)throw Error('Posizione fuori dai limiti della patch.');
  const base=pos-pos%block;
  let page=pages.get(base);
  if(!page){
   if(pages.size===count){
    const key=pages.keys().next().value;
    page=pages.get(key);pages.delete(key);
   }else page=new Uint8Array(block);
   read(file,page.subarray(0,Math.min(block,size-base)),base);
   pages.set(base,page);
  }
  return page;
 };
}
async function apply(src,patch,out){
 const sourceSize=src.getSize(),size=patch.getSize(),end=size-12;
 const page=cache(patch,size,2);
 let i=0,base=-1,current;
 function byte(){
  if(i>=end)throw Error('Patch incompleta.');
  if(i>=base+block||base<0){base=i;current=page(i)}
  return current[i++%block];
 }
 function num(){
  let v=0,f=1;
  for(let k=0;k<6;k++){
   const a=byte();v+=(a&127)*f;
   if(a&128)return v;
   f*=128;v+=f;
  }
  throw Error('Numero BPS non valido.');
 }
 function delta(){const n=num();return Math.floor(n/2)*(n%2?-1:1)}
 if([byte(),byte(),byte(),byte()].join()!=='66,80,83,49'||num()!==src.getSize())throw Error('ROM incompatibile con questa patch.');
 const length=num(),meta=num();
 if(!length||length>536870912||i+meta>end)throw Error('Dimensione BPS non valida.');
 for(let k=0;k<meta;k++)byte();
 // Sort reads by input block, then resolve in-batch copies in output order.
 const buf=new Uint8Array(16*1024*1024),tmp=new Uint8Array(block);
 const slots=1048576,heads=new Int32Array(4096);
 const from=new Uint32Array(slots),to=new Uint32Array(slots),len=new Uint32Array(slots),next=new Int32Array(slots);
 let j=0,a=0,b=0,start=0,used=0;
 async function flush(){
  for(let key=0;key<heads.length;key++){
   if(!heads[key])continue;
   const source=key<2048,at=(key%2048)*block;
   const piece=tmp.subarray(0,Math.min(block,(source?sourceSize:start)-at));
   const file=source?src:out;
   if(file.readPart)await file.readPart(piece,at);
   else read(file,piece,at);
   for(let h=heads[key];h;h=next[h]){
    const pos=from[h]%block;
    buf.set(piece.subarray(pos,pos+len[h]),to[h]);
   }
   heads[key]=0;
  }
  for(let h=1;h<=used;h++)if(next[h]===-1){
   const p=from[h],q=to[h],n=len[h];
   if(q-p>=n)buf.copyWithin(q,p,p+n);
   else for(let k=0;k<n;k++)buf[q+k]=buf[p+k];
  }
  write(out,buf.subarray(0,j-start),start);
  start=j;used=0;progress('Applicazione della patch',j,length);
 }
 while(i<end){
  const cmd=num(),type=cmd%4;
  let left=Math.floor(cmd/4)+1;
  if(left>length-j)throw Error('Patch oltre la dimensione prevista.');
  if(type===2)a+=delta();
  if(type===3){b+=delta();if(b<0||b>=j)throw Error('Riferimento BPS non valido.')}
  while(left){
   let n=Math.min(left,buf.length-(j-start));
   if(type===1){
    for(let k=0;k<n;k++)buf[j-start+k]=byte();
   }else{
    const h=++used,p=type===3?b:type===2?a:j;
    if(type===3&&p>=start){from[h]=p-start;next[h]=-1}
    else{
     n=Math.min(n,block-p%block,type===3?start-p:sourceSize-p);
     if(p<0||n<=0)throw Error('ROM incompleta.');
     const key=(type===3?2048:0)+Math.floor(p/block);
     from[h]=p;next[h]=heads[key];heads[key]=h;
    }
    to[h]=j-start;len[h]=n;
    if(type===2)a+=n;
    if(type===3)b+=n;
   }
   left-=n;j+=n;
   if(j-start===buf.length||used===slots-1||j===length)await flush();
  }
 }
 if(j!==length)throw Error('ROM risultante incompleta.');
 out.flush();
}
function digest(file,length,label){
 const buf=new Uint8Array(1024*1024);
 let c=-1;
 for(let i=0;i<length;i+=buf.length){
  const data=buf.subarray(0,Math.min(buf.length,length-i));
  read(file,data,i);c=crc(c,data);progress(label,i+data.length,length);
 }
 return (~c)>>>0;
}
// Browsers without synchronous OPFS handles can use immutable Blob blocks.
async function portable(rom,info,urls){
 const src={getSize:()=>rom.size,async readPart(data,at){
  const part=await readSlice(rom,at,at+data.length);
  if(part.byteLength!==data.length)throw Error('Lettura della ROM incompleta.');
  data.set(new Uint8Array(part));
 }};
 const bytes=new Uint8Array(info.size);
 const patch={getSize:()=>bytes.length,write(data,{at}){bytes.set(data,at);return data.length},
  read(data,{at}){data.set(bytes.subarray(at,at+data.length));return data.length}};
 await download(info,urls,patch);
 const tail=new DataView(bytes.buffer,bytes.length-12);
 if(digest(patch,info.size-4,'Verifica della patch')!==tail.getUint32(8,true))throw Error('Patch danneggiata.');
 let sourceCrc=-1;
 for(let i=0;i<rom.size;i+=4194304){
  const v=new Uint8Array(await readSlice(rom,i,i+4194304));
  sourceCrc=crc(sourceCrc,v);progress('Verifica della ROM originale',i+v.length,rom.size)
 }
 if(((~sourceCrc)>>>0)!==tail.getUint32(0,true))throw Error('Seleziona la ROM originale compatibile.');
 const chunks=[];let c=-1;
 const out={
  write(data,{at}){
   c=crc(c,data);chunks.push({start:at,end:at+data.length,file:new Blob([data])});return data.length;
  },
  async readPart(data,at){
   let used=0;
   for(const chunk of chunks){
    if(chunk.end<=at)continue;
    const count=Math.min(data.length-used,chunk.end-at);
    const piece=chunk.file.slice(at-chunk.start,at-chunk.start+count);
    const part=new Uint8Array(await readSlice(piece,0,piece.size));
    if(part.length!==count)throw Error('Lettura temporanea incompleta.');
    data.set(part,used);used+=count;at+=count;
    if(used===data.length)break;
   }
   if(used!==data.length)throw Error('Blocco temporaneo mancante.');
  },flush(){}
 };
 await apply(src,patch,out);
 const blob=new Blob(chunks.map(x=>x.file));
 if(((~c)>>>0)!==tail.getUint32(4,true))throw Error('Verifica finale non riuscita.');
 postMessage({done:true,file:blob});
}
async function unpack(file,expectedSize){
 if(/\.nds$/i.test(file.name))return file;
 if(!/\.zip$/i.test(file.name))throw Error('Scegli una ROM .nds o un archivio .zip.');
 const view=async(at,len)=>new DataView(await readSlice(file,at,at+len));
 const off=Math.max(0,file.size-65557),end=await view(off,file.size-off);
 let p=end.byteLength-22;
 while(p>=0&&(end.getUint32(p,true)!==0x06054b50||p+22+end.getUint16(p+20,true)!==end.byteLength))p--;
 if(p<0)throw Error('ZIP non valido. Estrai la ROM e scegli il file .nds.');
 let size=end.getUint32(p+12,true),start=end.getUint32(p+16,true);
 if(size>4*1024*1024||start+size>off+p)throw Error('Indice ZIP non supportato. Estrai il file .nds.');
 const cd=await view(start,size);
 let entry;
 for(let i=0;i<size;){
  if(i+46>size||cd.getUint32(i,true)!==0x02014b50)throw Error('Indice ZIP non valido.');
  const n=cd.getUint16(i+28,true),path=new TextDecoder().decode(new Uint8Array(cd.buffer,i+46,n));
  if(/\.nds$/i.test(path)&&!/(^|\/)(__MACOSX\/|\._)/.test(path)){
   if(entry)throw Error('Più ROM nello ZIP. Estrai e scegli solo quella originale.');
   entry={name:path.split('/').pop(),flags:cd.getUint16(i+8,true),method:cd.getUint16(i+10,true),len:cd.getUint32(i+20,true),raw:cd.getUint32(i+24,true),pos:cd.getUint32(i+42,true)}
  }
  i+=46+n+cd.getUint16(i+30,true)+cd.getUint16(i+32,true)
 }
 if(!entry)throw Error('Nessuna ROM .nds trovata nello ZIP.');
 if(entry.raw!==expectedSize)throw Error('La dimensione della ROM nello ZIP non corrisponde al gioco originale.');
 if(entry.flags&1||![0,8].includes(entry.method))throw Error('ZIP protetto o non supportato. Estrai prima la ROM.');
 const h=await view(entry.pos,30);
 if(h.getUint32(0,true)!==0x04034b50)throw Error('ZIP danneggiato.');
 const at=entry.pos+30+h.getUint16(26,true)+h.getUint16(28,true);
 if(at+entry.len>start)throw Error('Contenuto ZIP incompleto.');
 const piece=file.slice(at,at+entry.len);
 if(!entry.method)return new File([piece],entry.name);
 let ds;
 try{ds=new DecompressionStream('deflate-raw')}catch{throw Error('Estrai lo ZIP sul dispositivo e scegli il file .nds.')}
 const reader=piece.stream().pipeThrough(ds).getReader();
 let parts=[],total=0,buf=new Uint8Array(4194304),used=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  total+=value.length;
  if(total>expectedSize){await reader.cancel();throw Error('ZIP non valido.')}
  for(let i=0;i<value.length;){
   const n=Math.min(value.length-i,buf.length-used);buf.set(value.subarray(i,i+n),used);used+=n;i+=n;
   if(used===buf.length){parts.push(new Blob([buf]));used=0}
  }
  progress('Estrazione dello ZIP',total,expectedSize);
 }
 if(used)parts.push(buf.subarray(0,used));
 return new File(parts,entry.name,{type:'application/octet-stream'});
}
onmessage=async({data:{rom,info,urls,id,verify}})=>{
 let root,dir,success=false,handles=[];
 try{
  if(verify){
   const file=await unpack(rom,verify.size);
   if(file.size!==verify.size)throw Error('Dimensione diversa da quella prevista. Serve '+verify.title+' originale da '+(verify.size/1048576)+' MiB.');
   let c=-1;
   for(let i=0;i<file.size;i+=4194304){
    const chunk=new Uint8Array(await readSlice(file,i,i+4194304));
    c=crc(c,chunk);progress('Controllo della ROM',i+chunk.length,file.size)
   }
   const actual=((~c)>>>0).toString(16).padStart(8,'0').toUpperCase();
   if(actual!==verify.crc)throw Error('ROM non compatibile. CRC32 rilevato '+actual+', richiesto '+verify.crc+'. Scegli '+verify.title+' senza modifiche.');
   postMessage({verified:true,file});return;
  }
  if(!id||!globalThis.FileSystemFileHandle?.prototype.createSyncAccessHandle){await portable(rom,info,urls);return}

  async function open(key){
   const f=await dir.getFileHandle(key,{create:true});
   const h=await f.createSyncAccessHandle();handles.push(h);return h;
  }
  let patch;
  try{
   root=await navigator.storage.getDirectory();
   dir=await root.getDirectoryHandle(id,{create:true});
   patch=await open('patch');
  }catch{await portable(rom,info,urls);return}
  if(typeof patch.getSize()!=='number'){await portable(rom,info,urls);return}
  await download(info,urls,patch);
  const tail=new Uint8Array(12);read(patch,tail,info.size-12);
  const dv=new DataView(tail.buffer);
  if(digest(patch,info.size-4,'Verifica della patch')!==dv.getUint32(8,true))throw Error('Patch danneggiata. Riprova.');
  const src=await open('source');
  let c=-1;
  for(let i=0;i<rom.size;i+=2097152){
   const part=new Uint8Array(await readSlice(rom,i,i+2097152));
   c=crc(c,part);write(src,part,i);progress('Verifica della ROM originale',i+part.length,rom.size);
  }
  if(((~c)>>>0)!==dv.getUint32(0,true))throw Error('ROM incompatibile. Serve la ROM originale con CRC32 '+dv.getUint32(0,true).toString(16).padStart(8,'0').toUpperCase()+'.');
  const out=await open('result');
  await apply(src,patch,out);
  if(digest(out,out.getSize(),'Verifica del risultato')!==dv.getUint32(4,true))throw Error('Verifica finale non riuscita. Riprova.');
  success=true;
 }catch(e){
  postMessage({error:e.name==='QuotaExceededError'?'Spazio insufficiente. Libera spazio e riprova.':e.message||'Operazione non riuscita.'});
 }finally{
  for(const h of handles)try{await h.close()}catch{}
  if(dir&&success){
   for(const name of ['source','patch'])await dir.removeEntry(name).catch(()=>{});
   postMessage({done:true});
  }else if(root&&dir)await root.removeEntry(id,{recursive:true}).catch(()=>{});
 }
};
