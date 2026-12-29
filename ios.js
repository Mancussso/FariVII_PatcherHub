(()=>{
 const el=id=>document.getElementById('ios-'+id);
 const input=el('rom'),apply=el('apply'),save=el('save'),share=el('share'),bar=el('progress'),status=el('status');
 const key=apply.dataset.key,estimate=Hub.clock();
 let id,worker,url,result,root;
 const prefix='fari-bps-';
 async function cleanup(){
  if(url)URL.revokeObjectURL(url);
  url=result=null;
  save.hidden=share.hidden=true;
  const old=id;id=null;
  if(old&&root)await root.removeEntry(old,{recursive:true}).catch(()=>{});
 }
 function finish(msg){
  worker?.terminate();worker=null;bar.hidden=true;
  input.disabled=false;apply.disabled=!input.files.length;status.textContent=msg;
 }
 function fail(msg){finish(msg);cleanup()}
 input.onchange=()=>{
  cleanup();
  const file=input.files[0];
  const valid=file&&/\.nds$/i.test(file.name)&&file.size>0&&file.size<=536870912;
  apply.disabled=!valid;
  status.textContent=valid?'ROM selezionata. Puoi applicare la patch.':'Seleziona un file .nds originale. Estrai prima gli eventuali archivi ZIP.';
 };
 async function storage(){
  root=await navigator.storage?.getDirectory?.().catch(()=>null);
  if(!root?.keys)return;
  for await(const name of root.keys()){
   if(/^fari-bps-\d+-[a-f0-9]+$/.test(name)&&Date.now()-Number(name.split('-')[2])>86400000)
    await root.removeEntry(name,{recursive:true}).catch(()=>{});
  }
 }
 apply.onclick=async()=>{
  const rom=input.files[0];if(!rom||worker)return;
  input.disabled=apply.disabled=true;bar.hidden=false;bar.removeAttribute('value');
  status.textContent='Preparazione della patch…';
  try{
   await cleanup();await storage().catch(()=>{root=null});
   const info=PatchCatalog.entry(await PatchCatalog.load(),key);
   if(info.format!=='bps')throw Error('Per questa patch usa il metodo manuale qui sotto.');
   id=root&&prefix+Date.now()+'-'+Math.random().toString(16).slice(2);
   worker=new Worker('../ios-worker.js?v=1');
   worker.onerror=()=>fail('Elaborazione interrotta. Verifica lo spazio libero e riprova in Safari.');
   worker.onmessage=async({data})=>{
    if(data.error){fail(data.error);return}
    if(!data.done){bar.value=data.percent;status.textContent=data.label+' · '+data.percent+'%'+estimate(data.label,data.percent);return}
    try{
     let file=data.file;
     if(!file){
      const dir=await root.getDirectoryHandle(id);
      file=await (await dir.getFileHandle('result')).getFile();
     }
     const name=info.name.replace(/\.bps$/i,'.nds');
     result=new File([file],name,{type:'application/octet-stream'});
     url=URL.createObjectURL(result);save.href=url;save.download=name;save.hidden=false;
     finish('ROM italiana verificata · '+Math.round(result.size/1048576)+' MiB. Tocca Scarica ROM .nds e attendi la fine del download prima di chiudere la pagina.');apply.disabled=true;
     try{if(navigator.canShare?.({files:[result]}))share.hidden=false}catch{}
    }catch{fail('Impossibile preparare il download. Controlla lo spazio libero e riprova.')}
   };
   worker.postMessage({rom,info,urls:PatchCatalog.targets(info).map(t=>t.url),id});
  }catch(e){fail(e.message)}
 };
 share.onclick=async()=>{
  try{await navigator.share({files:[result]})}catch(e){if(e.name!=='AbortError')status.textContent='Usa Scarica ROM per salvare il file.'}
 };
 addEventListener('pagehide',e=>{if(!e.persisted){worker?.terminate();cleanup()}});
})();