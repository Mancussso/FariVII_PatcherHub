# Cartridge Club — FariVII PatcherHub

## Direzione
Un'identità da fan club e negozio di cartucce: tipografia forte, artwork originali, geometrie nette, fondo prugna e accenti vivaci. Non una dashboard SaaS. La UI deve aiutare l'utente a scegliere un progetto, verificare la ROM e applicare una patch.

## Token
| Ruolo | Valore |
|---|---|
| Sfondo | `#19172D` |
| Pannelli | `#292347` |
| Superficie interna | `#211D38` |
| Testo | `#F8F1D9` |
| Testo secondario | `#CCC4DC` |
| Bordo | `#554B78` |
| Ombra grafica | `#8470FF` |
| Hub / Boundless | `#DFFF54` |
| Heartfelt Gold | `#FFD568` |
| Platinum Reforged | `#FF8F90` |

Titoli: **Barlow Condensed 700**. Testo: **Space Grotesk 400/700**. I font sono distribuiti localmente in `cartridge-fonts.css` con licenze OFL e fallback di sistema. Usare il maiuscolo per i titoli espositivi, non per interi paragrafi. 

## Componenti
- Header: nome e favicon del progetto, navigazione subito sotto, pagina corrente evidenziata. 
- Hero: titolo grande, artwork originale non ritagliato, contorno del progetto e ombra viola solida.
- Card progetto: immagine originale, versione, nome, descrizione, link di apertura; un colore per progetto.
- CTA primaria: sfondo nell'accento del progetto, testo scuro, angoli netti e ombra viola; secondaria: fondo scuro e bordo. Stato disabilitato senza ombra.
- Patcher: avviso ROM e CRC in ambra; area caricamento tratteggiata, scelta a radio con stato selezionato chiaro. Download manuale resta un semplice link sottolineato separato dalla selezione, non un pulsante primario.
- Stati: verde per successo, rosso per errore, ambra per avvisi; mantenere sempre il messaggio testuale.
- Tutorial/iOS: pannelli e passaggi in ordine, numeri leggibili, link alle patch e indicazioni Phosphor.
- Randomizer: pannelli a due colonne su desktop, flusso a colonna singola su mobile; disclosure e stati nascosti preservati.
- Wiki: palette e tipografia compatibili, navigazione e funzionalità di consultazione invariate.

## Regole di implementazione
`ui.css` è il layer comune. Usare `data-page` e `data-project` esistenti: evitare nuovi colori o CSS copiati pagina per pagina. Non modificare IDs, data attributi, file di patch, cataloghi, checksum o script per motivi estetici. Adeguare lo stile delle wiki locali nel loro CSS, separato dal runtime. La wiki Platinum esterna non è gestita da questa repository.

## Responsive e accessibilità
Margini fluidi, griglia a colonna singola sui dispositivi stretti, focus visibile, target di navigazione di 44px, testo di stato esplicito, contrasto testo/sfondo elevato, rispetto di `prefers-reduced-motion`. Non usare colore come unico segnale per selezione o errori. 
