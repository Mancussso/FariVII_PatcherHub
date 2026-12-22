// Lightweight static/interface wiring test. No browser dependency.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'boundless-black-2/randomizer.html'),'utf8'),js=fs.readFileSync(path.join(root,'boundless-black-2/randomizer.js'),'utf8'),standalone=fs.readFileSync(path.join(root,'Randomizer.html'),'utf8');
assert.equal(standalone,html.replace('<script src="randomizer.js"></script>','<script>\n'+js+'\n</script>'));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
for(const [,id] of js.matchAll(/\bel\('([^']+)'\)/g))assert(ids.includes(id),'Missing ID '+id);
const presets=Function(js.split('const el=id')[0]+';return PRESETS')();
const names=[...html.matchAll(/\bname="([^"]+)"/g)].map(m=>m[1]);
for(const preset of Object.values(presets))for(const name of Object.keys(preset))assert(names.includes(name),'Missing preset field '+name);
for(const key of ['starterPool','starterBan','starterBase','starterThree','starterBalanced','starterCustom','starterPick1','starterPick2','starterPick3','wildGlobal','wildProgressive','competitive'])assert(names.includes(key));
for(const key of Object.keys(presets))assert(html.includes('value="'+key+'"'));
console.log('UI wiring and standalone parity OK');
