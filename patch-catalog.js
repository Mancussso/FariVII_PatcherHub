(() => {
  'use strict';
  const root = new URL('./', document.currentScript.src);
  const folders = {eng:'INGLESE', ita:'ITALIANO', def:'DEFINITIVE'};
  const game = location.pathname.split('/').find(p => ['boundless-black-2','heartfelt-gold','platinum-reforged'].includes(p));
  const encode = path => path.split('/').map(encodeURIComponent).join('/');
  async function load() {
    // Always read the current catalog, including in an installed PWA.
    const url = new URL('patch-index.json', root);
    url.searchParams.set('t', Date.now());
    const response = await fetch(url, {cache:'no-store'});
    if (!response.ok) throw Error('Indice patch temporaneamente non disponibile (HTTP '+response.status+'). Riprova tra poco.');
    return response.json();
  }
  function entry(catalog, key) {
    const folder = folders[key], item = catalog[game]?.[folder];
    if (item?.error) throw Error(item.error);
    if (!item || !item.path.startsWith(game+'/PATCH/'+folder+'/') ||
        item.path !== game+'/PATCH/'+folder+'/'+item.name ||
        !['bps','xdelta'].includes(item.format) || !Number.isSafeInteger(item.size) ||
        item.size <= 0 || !/^[a-f0-9]{40}$/.test(item.sha)) {
      throw Error('Indice non valido per la cartella '+folder+'.');
    }
    return item;
  }
  function urlFor(base, item) {
    const url = new URL(encode(item.path), base);
    url.searchParams.set('v', item.sha);
    return url.href;
  }
  function targets(item) {
    return [
      {url:urlFor(root,item),label:'GitHub Pages'},
      {url:urlFor('https://raw.githubusercontent.com/Mancussso/FariVII_PatcherHub/main/',item),label:'GitHub Raw'},
      {url:urlFor('https://cdn.jsdelivr.net/gh/Mancussso/FariVII_PatcherHub@main/',item),label:'jsDelivr CDN'}
    ];
  }
  window.PatchCatalog = {load,entry,targets};
  // Download the bytes, not a navigation response: Safari may otherwise
  // save a GitHub error page or append ".html" to an XDelta filename.
  async function fetchIOSPatch(item) {
    if (!item.name.toLowerCase().endsWith('.'+item.format)) throw Error('Estensione patch non valida.');
    for (const target of targets(item)) {
      try {
        const response = await fetch(target.url, {cache:'no-store'});
        if (!response.ok || /(?:text\/html|application\/xhtml\+xml)/i.test(response.headers.get('content-type') || '')) {
          throw Error('Risposta non valida');
        }
        const blob = await response.blob();
        if (blob.size !== item.size) throw Error('Dimensione non valida');
        const signature = new Uint8Array(await blob.slice(0,4).arrayBuffer());
        const valid = item.format === 'bps'
          ? signature.length === 4 && signature[0] === 66 && signature[1] === 80 && signature[2] === 83 && signature[3] === 49
          : signature.length === 4 && signature[0] === 0xd6 && signature[1] === 0xc3 && signature[2] === 0xc4;
        if (!valid) throw Error('Formato non valido');
        // Explicit binary MIME type prevents Safari from treating it as HTML.
        return new Blob([blob], {type:'application/octet-stream'});
      } catch(e) {
        console.warn('Download iOS non riuscito da '+target.label, e);
      }
    }
    throw Error('Patch non disponibile o in aggiornamento. Riprova tra poco.');
  }

  async function setupIOS() {
    const cards = [...document.querySelectorAll('a[data-patch]')];
    if (!cards.length) return;
    let downloading = false;
    function showItem(card, item) {
      const key = card.dataset.patch;
      card.querySelector('[data-patch-format]').textContent = item.format === 'bps' ? 'BPS' : 'XDelta';
      document.querySelectorAll('[data-patch-filename="'+key+'"]').forEach(el => {el.textContent = item.name;});
    }
    let catalog, error;
    try { catalog = await load(); } catch(e) { error = e; }
    for (const card of cards) {
      const key = card.dataset.patch;
      const status = card.querySelector('span');
      status.setAttribute('aria-live','polite');
      let readyURL = null;
      card.href = '#';
      card.removeAttribute('aria-disabled');
      card.removeAttribute('download');
      try {
        if (error) throw error;
        showItem(card, entry(catalog,key));
      } catch(e) {
        status.textContent = 'Patch non disponibile · Riprova';
        document.querySelectorAll('[data-patch-filename="'+key+'"]').forEach(el => {el.textContent = e.message;});
      }
      card.addEventListener('click', async event => {
        // A second real tap is also supported if Safari blocks the automatic save.
        if (readyURL) return;
        event.preventDefault();
        if (downloading) return;
        downloading = true;
        card.setAttribute('aria-busy','true');
        status.textContent = 'Verifica aggiornamenti…';
        try {
          // Re-read the catalog on every new download, even for an open tab.
          const item = entry(await load(),key);
          showItem(card,item);
          status.textContent = 'Download e verifica in corso…';
          const blob = await fetchIOSPatch(item);
          readyURL = URL.createObjectURL(blob);
          const savedURL = readyURL;
          card.href = readyURL;
          card.download = item.name;
          status.textContent = 'File pronto · Scarica ↓';
          setTimeout(() => {
            URL.revokeObjectURL(savedURL);
            if (readyURL === savedURL) {
              readyURL = null;
              card.href = '#';
              card.removeAttribute('download');
              status.textContent = 'Scarica patch ↓';
            }
          }, 120000);
          card.click();
        } catch(e) {
          status.textContent = e.message + ' · Riprova';
        } finally {
          downloading = false;
          card.removeAttribute('aria-busy');
        }
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',setupIOS); else setupIOS();
})();
