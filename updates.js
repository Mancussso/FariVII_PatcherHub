(async()=>{
const {games,names,url,local}=Hub,area=document.getElementById('history');
const ids=['1.1.0','1.0.15','0.8.2'],notes=[
 [['28 dicembre 2026','1.1.0','DEFINITIVE ITA in una sola patch. Include ripristino PP, menu SELECT, informazioni Pokédex e strumenti lasciati dai Pokémon.'],['27 dicembre 2026','1.1.0','Aggiornato il file della patch DEFINITIVE.'],['23 dicembre 2026','1.1.0','Passaggio della patch DEFINITIVE dal formato XDelta al BPS.']],
 [['28 dicembre 2026','1.0.15','La patch italiana ora si applica direttamente a HeartGold originale.'],['20 dicembre 2026','1.0.15','Distribuzione delle patch inglese e italiana separate.']],
 [['30 dicembre 2026','0.8.2','Aggiornata la patch italiana WiiCheat per Pokémon Platinum USA Rev 1.'],['28 dicembre 2026','0.8.1','Nuova versione italiana in una sola patch BPS per Platino originale.'],['20 dicembre 2026','0.7.3','Versione con patch separate.']]
];
let data;try{data=await fetch(url('patch-index.json'),{cache:'no-store'}).then(r=>r.json())}catch{area.textContent='Indice non disponibile. Riprova quando sei online.';return}
for(const [i,g] of games.entries()){
 const item=Object.values(data[g]||{})[0];
 const section=document.createElement('section');section.className='hub-box';area.append(section);
 if(!item?.path||!item?.sha||!item.path.startsWith(g+'/PATCH/')){section.textContent=names[i]+' · patch non disponibile';continue}
 const v=item.name.match(/\d+\.\d+\.\d+/)?.[0]||ids[i];
 const history=notes[i].map(([d,n,t])=>'<li><b>'+d+' · v'+n+'</b><br>'+t+'</li>').join('');
 section.innerHTML='<span class="hub-tag">Versione '+v+'</span><h2>'+names[i]+'</h2><p class="date"></p><p>'+ (v===ids[i]?notes[i][0][2]:'È disponibile un nuovo file di patch.')+'</p><details><summary>Cronologia e modifiche</summary><ol>'+history+'</ol><a href="https://github.com/Mancussso/FariVII_PatcherHub/commits/main/'+g+'/PATCH/">Tutte le revisioni su GitHub ↗</a></details><hr><p><strong>Salvataggi · compatibilità da verificare.</strong> Conserva una copia del salvataggio in gioco. Controlla la partita prima di salvare nella nuova versione. <a href="'+g+'/tutorial.html">Guida al trasferimento</a></p><div class="hub-actions"><a class="hub-btn primary" href="'+g+'/applica-patch.html">Applica patch</a><button type="button"></button></div><p class="note" role="status"></p>';
 const date=section.querySelector('.date'),btn=section.querySelector('button'),note=section.querySelector('.note');
 const dateKey='date-'+item.sha;
 date.textContent='Aggiornamento · '+local.read(dateKey,v===ids[i]?notes[i][0][0]:'data da verificare');
 fetch('https://api.github.com/repos/Mancussso/FariVII_PatcherHub/commits?per_page=1&path='+encodeURIComponent(g+'/PATCH/')).then(r=>r.json()).then(a=>{
 const stamp=new Date(a[0].commit.committer.date).toLocaleDateString('it-IT',{dateStyle:'long',timeZone:'Europe/Rome'});date.textContent='Aggiornamento · '+stamp;local.write(dateKey,stamp)
 }).catch(()=>{});
 if(!('caches' in window)||!('serviceWorker' in navigator)){btn.hidden=true;continue}
 const link=new URL(item.path,url(''));link.searchParams.set('v',item.sha);
 let cache;try{cache=await caches.open('farivii-patches-v1')}catch{btn.hidden=true;note.textContent='Salvataggio offline non disponibile.';continue}
 let saved=!!(await cache.match(link));
 function refresh(){btn.textContent=saved?'Rimuovi copia offline':'Salva offline · '+Math.ceil(item.size/1048576)+' MiB'}
 refresh();btn.onclick=async()=>{
  btn.disabled=true;
  try{
   if(saved){await cache.delete(link);note.textContent='Copia offline rimossa.'}
   else{
    note.textContent='Download della patch…';
    const response=await fetch(link,{cache:'no-store'});
    if(!response.ok)throw Error();
    const blob=await response.blob();if(blob.size!==item.size||await blob.slice(0,4).text()!=='BPS1')throw Error();
    await cache.put(link,new Response(blob,{headers:{'Content-Type':'application/octet-stream','Content-Length':String(blob.size)}}));
    for(const request of await cache.keys())if(request.url.startsWith(url(g+'/PATCH/'))&&request.url!==link.href)await cache.delete(request);
    note.textContent='Patch disponibile offline in questo browser. Usa Applica patch qui sopra.';
   }
   saved=!saved;refresh()
  }catch{note.textContent='Operazione non riuscita. Controlla connessione e spazio libero.'}finally{btn.disabled=false}
 }
}
})();
