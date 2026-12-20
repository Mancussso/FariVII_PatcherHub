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
  // iOS cards and matching instructions are populated from the very same catalog.
  async function setupIOS() {
    const cards = [...document.querySelectorAll('a[data-patch]')];
    if (!cards.length) return;
    let catalog, error;
    try { catalog = await load(); } catch(e) { error = e; }
    for (const card of cards) {
      const key = card.dataset.patch;
      try {
        if (error) throw error;
        const item = entry(catalog,key);
        card.href = urlFor(root,item);
        card.download = item.name;
        card.removeAttribute('aria-disabled');
        card.querySelector('[data-patch-format]').textContent = item.format === 'bps' ? 'BPS' : 'XDelta';
        document.querySelectorAll('[data-patch-filename="'+key+'"]').forEach(el => {el.textContent = item.name;});
      } catch(e) {
        card.removeAttribute('href');
        card.setAttribute('aria-disabled','true');
        card.querySelector('small').textContent = e.message;
        card.querySelector('span').textContent = 'Patch non disponibile';
        document.querySelectorAll('[data-patch-filename="'+key+'"]').forEach(el => {el.textContent = 'Patch non disponibile';});
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',setupIOS); else setupIOS();
})();
