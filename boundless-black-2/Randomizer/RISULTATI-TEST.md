# Verifica locale · Beta 7

ROM di prova: Definitive Radiant, CRC32 **B989C9D1**, 536.870.912 byte.
Node.js 24.24.0. Nessuna ROM di output, patch o immagine estratta è distribuita.
 
| Test | Risultato |
|---|---|
| randomizer.cjs | OK |
| checkbst.cjs | OK, tolleranze 5/10/15/20% |
| trainers.cjs | OK, tolleranze 0/5/10/15/20% |
| advanced.cjs | OK, 1.139 allenatori e linea evolutiva del rivale |
| beta4.cjs | OK, regressioni dei filtri, associazioni globali, squadre competitive e tutti i 13 preset |
| beta6.cjs | OK, incontri, forme, Challenge, 41 boss separati, squadre progressive, evoluzioni e STAB starter |
| beta7.cjs | OK, tutte le 9 generazioni, filtri BST, nuovi preset, limiti livelli, tutte le MT senza modifica delle MN, 290 livelli evolutivi cambiati, strumenti unici e 3.571 slot di abilità nascosta verificati, convalida preliminare |
| starter-list.cjs | OK, 3.075 verifiche di valigetta, palette e nome per 1.025 specie |
| preview.cjs | OK, 1.025 anteprime locali |
| ui.cjs | OK, parità sito/standalone, controlli, riferimenti e preset |
| node --check | OK |

Limiti: non è stata effettuata una prova in emulatore o una prova end-to-end con
browser reale; il browser headless locale non è disponibile. Prima della
pubblicazione, provare una nuova partita. Le funzioni più invasive non sono
state implementate. Nessuna modifica ai file originali e nessuna modifica a
GitHub.
