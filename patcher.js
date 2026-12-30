(()=>{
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

async function stableCopy(file,onProgress){
 const pieces=[];
 for(let i=0;i<file.size;i+=2097152){
  const block=await readSlice(file,i,i+2097152);
  pieces.push(new Blob([block]));onProgress(Math.floor((i+block.byteLength)*100/file.size))
 }
 return new File(pieces,file.name,{type:'application/octet-stream'})
}
const $=id=>document.getElementById(id),game=location.pathname.split('/').at(-2);
const config={
 'boundless-black-2':{title:'Pokémon Black 2 (USA, Europe)',crc:'D4427FD1',size:536870912,key:'def'},
 'heartfelt-gold':{title:'Pokémon HeartGold (USA)',crc:'C180A0E9',size:134217728,key:'ita'},
 'platinum-reforged':{title:'Pokémon Platinum (USA, Rev 1)',crc:'69D628E8',size:134217728,key:'ita'}
}[game];
const input=$('romFile'),remember=$('saveBtn'),remove=$('removeBtn'),apply=$('applyBtn'),download=$('downloadRom'),share=$('shareRom'),bar=$('progress'),status=$('status'),note=$('memory'),output=$('output'),random=$('nextRandom');
let db,stored=false,fromMemory=false,busy=false,worker,rom,result,folder,root,url;
function draw(){
 input.disabled=busy;apply.disabled=busy||!rom||!!result;
 remember.disabled=busy||!rom||!db||fromMemory;
 remember.textContent=fromMemory?'Originale salvata':stored?'Sostituisci copia salvata':'Salva ROM originale';
 remove.hidden=!stored;remove.disabled=busy;
 $('romName').textContent=rom?rom.name+' · '+(rom.size/1048576)+' MiB · CRC32 '+config.crc:'';
 output.hidden=!result;bar.hidden=!busy;
}
function memory(action,value,key=game){
 return new Promise((ok,no)=>{
  const tx=db.transaction('roms',action==='get'?'readonly':'readwrite'),store=tx.objectStore('roms');
  const req=action==='put'?store.put(value,key):store[action](key);
  tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(tx.error||Error('Archivio non disponibile.'));
 })
}
async function clearChunks(entry){
 if(!entry?.prefix?.startsWith(game+'/chunks/')||!Number.isInteger(entry.count)||entry.count>128)return;
 for(let i=0;i<entry.count;i++)await memory('delete',null,entry.prefix+i)
}
async function persist(file){
 const old=await memory('get');
 try{
  await memory('put',{name:file.name,blob:file.slice(0,file.size,'application/octet-stream')});
 }catch{
  // Some WebKit storage modes support ArrayBuffers but reject large Blob records.
  const entry={name:file.name,prefix:game+'/chunks/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'/',count:0};
  try{
   for(let at=0;at<file.size;at+=8388608){
    const chunk=await readSlice(file,at,at+8388608);
    await memory('put',chunk,entry.prefix+entry.count);
    entry.count++;bar.value=Math.floor(100*(at+chunk.byteLength)/file.size)
   }
   await memory('put',entry)
  }catch(e){await clearChunks(entry).catch(()=>{});throw e}
 }
 await clearChunks(old).catch(()=>{})
}
async function restore(old){
 if(old.blob)return old.blob;
 if(!old.prefix?.startsWith(game+'/chunks/')||old.count!==config.size/8388608)throw Error();
 const parts=[];
 for(let i=0;i<old.count;i++){
  const chunk=await memory('get',null,old.prefix+i);
  if(chunk?.byteLength!==8388608)throw Error();
  parts.push(new Blob([chunk]));bar.value=Math.floor(100*(i+1)/old.count)
 }
 return new Blob(parts)
}
function task(data){
 return new Promise((ok,no)=>{
  const w=worker=new Worker('../patch-worker.js?v=7'),clock=Hub.clock();
  w.onerror=()=>no(Error('Operazione interrotta. Controlla lo spazio libero e riprova.'));
  w.onmessage=({data:d})=>{
   if(d.error)return no(Error(d.error));
   if(d.verified||d.done)return ok(d);
   bar.value=d.percent;status.textContent=d.label+' · '+d.percent+'%'+clock(d.label,d.percent);
  };
  w.postMessage(data)
 }).finally(()=>{worker?.terminate();worker=null})
}
function start(text){busy=true;bar.removeAttribute('value');status.textContent=text;draw()}
function finish(text){busy=false;status.textContent=text;draw()}
async function cleanup(){
 if(url)URL.revokeObjectURL(url);
 download.removeAttribute('href');url=result=null;
 const old=folder;folder=null;
 if(old&&root)await root.removeEntry(old,{recursive:true}).catch(()=>{});
}
async function choose(file,saved=false){
 rom=null;fromMemory=false;
 start('Verifica della ROM originale…');
 try{
  await cleanup();
  if(random&&$('randomFrame').hasAttribute('src')){
   const frame=$('randomFrame');frame.onload=null;frame.removeAttribute('src');
  }
  let checked;
  try{checked=await task({rom:file,verify:config})}
  catch(e){
   if(!e.message.includes('Lettura interrotta')&&!e.message.includes('object can not be found'))throw e;
   status.textContent='Preparazione locale in blocchi…';
   file=await stableCopy(file,p=>bar.value=p);
   checked=await task({rom:file,verify:config});
  }
  rom=/\.nds$/i.test(file.name)?file:checked.file;fromMemory=saved;
  if(saved)note.textContent='Originale recuperata da questo browser. Puoi usarla per i prossimi aggiornamenti.';
  else if(stored)note.textContent='La copia salvata resta disponibile finché non la sostituisci o la rimuovi.';
  finish('ROM compatibile. Puoi applicare la patch italiana.');
 }catch(e){finish((saved?'Copia salvata non leggibile. ':'')+e.message)}
}
input.onchange=()=>{const f=input.files[0];if(f)choose(f)};
remember.onclick=async()=>{
 if(!db||!rom||busy||fromMemory)return;
 if(stored&&!confirm('Sostituire la ROM originale salvata per questo gioco?'))return;
 start('Salvataggio in questo browser…');
 try{
  await persist(rom);
  stored=fromMemory=true;note.textContent='Copia salvata in questo browser. Mantieni anche il file originale sul dispositivo.';
  finish(result?'ROM italiana pronta per il download.':'ROM originale salvata e verificata.');
 }catch{finish('Memoria locale insufficiente o non disponibile. Puoi comunque usare il patcher.')}
};
remove.onclick=async()=>{
 if(busy||!stored||!confirm('Rimuovere la copia originale da questo browser? Il file sul dispositivo resterà intatto.'))return;
 start('Rimozione della copia…');
 try{
  const old=await memory('get');await memory('delete');await clearChunks(old).catch(()=>{});stored=fromMemory=false;
  note.textContent='Copia rimossa. La ROM selezionata resta disponibile solo per questa sessione.';
  finish(result?'ROM italiana pronta per il download.':rom?'ROM compatibile.':'Scegli il file originale.');
 }catch{finish('Impossibile rimuovere la copia salvata. Riprova.')}
};
async function storage(info){
 try{
  root=await navigator.storage?.getDirectory?.();
  if(!root)return null;
  if(root.keys)for await(const key of root.keys()){
   if(/^fari-bps-\d+-[a-f0-9]+$/.test(key)&&Date.now()-Number(key.split('-')[2])>86400000)await root.removeEntry(key,{recursive:true}).catch(()=>{});
  }
  const estimate=await navigator.storage.estimate?.();
  if(estimate&&estimate.quota-estimate.usage<rom.size+info.size+(rom.size===536870912?rom.size:280000000))return null;
  return 'fari-bps-'+Date.now()+'-'+Math.random().toString(16).slice(2);
 }catch{return null}
}
apply.onclick=async()=>{
 if(busy||!rom||result)return;
 start('Controllo della patch più recente…');
 try{
  const info=PatchCatalog.entry(await PatchCatalog.load(),config.key);
  if(info.format!=='bps')throw Error('Formato non compatibile. Scarica la patch per applicarla manualmente.');
  $('patchName').textContent=info.name;
  folder=await storage(info);
  const data=await task({rom,info,id:folder,urls:PatchCatalog.targets(info).map(t=>t.url)});
  const file=data.file||await (await (await root.getDirectoryHandle(folder)).getFileHandle('result')).getFile();
  const name=info.name.replace(/\.bps$/i,'.nds');
  result=new File([file],name,{type:'application/octet-stream'});
  url=URL.createObjectURL(result);download.href=url;download.download=name;
  $('outName').textContent=name+' · '+(result.size/1048576).toFixed(1)+' MiB';
  share.hidden=true;
  try{share.hidden=!navigator.canShare?.({files:[result]})}catch{}
  finish('Verifica completata. Scarica la ROM e attendi la fine del download prima di chiudere la pagina.');
  output.scrollIntoView({block:'nearest'});
 }catch(e){await cleanup();finish(e.message||'Operazione non riuscita. Riprova.')}
};
share.onclick=async()=>{try{await navigator.share({files:[result]})}catch(e){if(e.name!=='AbortError')status.textContent='Usa Scarica ROM .nds per salvare il file.'}};
if(random)random.onclick=()=>{
 if(!result||busy)return;
 const frame=$('randomFrame');
 if(!frame.src){
  frame.onload=()=>{
   try{
    const field=frame.contentDocument.getElementById('rom'),dt=new DataTransfer();
    dt.items.add(result);field.files=dt.files;field.dispatchEvent(new Event('change',{bubbles:true}));
    if(!field.files.length)throw Error();
   }catch{alert('Scarica la ROM italiana e selezionala nel Randomizer.')}
  };
  frame.src='Randomizer/Randomizer.html'
 }
 $('randomDialog').showModal()
};
$('closeRandom')?.addEventListener('click',()=>$('randomDialog').close());
addEventListener('pagehide',e=>{if(!e.persisted){worker?.terminate();cleanup()}});
PatchCatalog.load().then(c=>{$('patchName').textContent=PatchCatalog.entry(c,config.key).name}).catch(()=>{$('patchName').textContent='Indice non disponibile. Riprova con una connessione attiva.'});
(async()=>{
 start('Ricerca della copia salvata…');
 try{
  db=await new Promise((ok,no)=>{
   const req=indexedDB.open('rom-patcher-test-db',1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('roms'))req.result.createObjectStore('roms')};
   req.onsuccess=()=>ok(req.result);req.onerror=req.onblocked=()=>no(Error());
  });
  const old=await memory('get');
  if(old){
   stored=true;
   try{await choose(new File([await restore(old)],old.name||'ROM.nds'),true)}
   catch{finish('Copia salvata incompleta. Seleziona di nuovo la ROM originale.')}
   return
  }
 }catch{db=null;note.textContent='Salvataggio nel browser non disponibile. Puoi applicare la patch e scaricare il file.'}
 finish('Seleziona la ROM originale per iniziare.')
})();
})();
