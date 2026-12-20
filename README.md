# Gorilla Night Shift

Gioco VR horror per **Meta Quest**. Sei un gorilla in turno di notte in un magazzino buio.
Ti muovi come in Gorilla Tag: spingi le mani contro pavimento, muri e casse per correre,
arrampicarti e saltare.

Gira nel browser del Quest (WebXR, three.js) e si puo' installare sul visore come app.

## Giocare sul Quest

Lo zip dei sorgenti **non** si apre sul Quest. Per provare il gioco ci sono tre strade.

**File singolo da scaricare (per provare subito)**

`gorilla-night-shift.html` e' il gioco intero in un solo file, col gorilla incorporato.
Si crea con `python3 tools/build-single.py` (esce in `dist/`) e viene allegato a ogni release.
1. Scarica il file dal browser del Quest (dalla pagina Releases).
2. Aprilo dall'app **File** del visore (o dalla cartella Download del browser) con il **Meta Quest Browser**.
3. Premi **ENTER VR**.

Serve internet, perche' three.js e PeerJS vengono scaricati da una CDN. Il Quest Browser potrebbe rifiutare
alcune funzioni sui file locali (WebXR, microfono): in quel caso usa il link qui sotto.

**Metodo consigliato (link)**
1. Su GitHub apri **Settings > Pages** e scegli **Source: GitHub Actions**.
2. Dopo il primo push su `main` il workflow pubblica il gioco su
   `https://<utente>.github.io/<repo>/`.
3. Nel **Meta Quest Browser** apri quell'indirizzo e premi **ENTER VR**.
4. Per averlo tra le app: menu del browser > **Install**. Si apre a schermo intero e funziona anche offline.

**App installabile (APK nelle Releases)**

L'APK e' un involucro (Trusted Web Activity) che apre il gioco online a schermo intero, costruito con lo strumento
ufficiale di Meta ([guida](https://developers.meta.com/horizon/documentation/web/pwa-packaging/)).

Perche' parta a schermo intero Android deve poter verificare che il sito e l'app sono tuoi. Questo richiede un file
`assetlinks.json` nella **radice** del sito, e GitHub Pages lo permette solo per il repository speciale
**`<utente>.github.io`** (oppure con un dominio tuo). Quindi: chiama il repository `<utente>.github.io`.

Passi, la prima volta:
1. Repository `<utente>.github.io` con il progetto su `main`, Pages su **Source: GitHub Actions**, primo deploy finito.
2. Crea una chiave una volta sola (serve per tutti gli aggiornamenti) e salvala nei secrets del repo:
   `keytool -genkeypair -keystore android.keystore -alias gns -keyalg RSA -keysize 2048 -validity 10000`
   poi `ANDROID_KEYSTORE_BASE64` (`base64 -w0 android.keystore`), `ANDROID_KEYSTORE_PASSWORD`
   e, se l'alias non e' `gns`, `ANDROID_KEY_ALIAS`.
3. Pubblica la release: `git tag v0.1.0 && git push --tags` (o Actions > Release > Run workflow).
   Nel log del lavoro `apk`, passo **Impronta della chiave**, trovi la riga `SHA256:` e il package.
4. Crea `.well-known/assetlinks.json` nella radice del repo, con quell'impronta, e fai push:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "io.github.gorillanightshift",
    "sha256_cert_fingerprints": ["INCOLLA:QUI:LA:IMPRONTA:SHA256"]
  }
}]
```
5. Sul Quest attiva la **modalita' sviluppatore** (app Meta Horizon sul telefono > Dispositivi > Impostazioni visore).
6. Scarica l'`.apk` dalle Releases e installalo con l'app **File** del visore, con SideQuest, oppure dal PC:
   `adb install gorilla-night-shift-0.1.0.apk`. Poi apri **Origini sconosciute** nella libreria.

Senza il passo 4 l'app si installa ma mostra la barra del browser invece dello schermo intero.
Senza il passo 2 ogni release ha una firma diversa e va disinstallata la vecchia prima di installare la nuova.

## Sviluppo in locale

```bash
npm start        # server su http://localhost:8080
npm test         # test della locomozione, senza visore
```

Il WebXR richiede HTTPS, tranne che su `localhost`. Per provare dal Quest mentre sviluppi:
collega il visore al PC, attiva la modalita' sviluppatore e usa `adb reverse tcp:8080 tcp:8080`,
poi apri `http://localhost:8080` nel browser del Quest.

## Com'e' fatto

| File | Cosa fa |
| --- | --- |
| `src/locomotion.js` | Movimento stile Gorilla Tag (mani incollate alle superfici, lancio al distacco, collisioni del corpo). Senza dipendenze, testato in Node. |
| `src/world.js` | Magazzino di prova, ceppo di partenza, specchio, computer, luci e atmosfera. |
| `src/terminal.js` | Terminale del computer: nome, codice, turno, microfono, tastiera sullo schermo. Testato in Node. |
| `src/net.js` | Stanze online (PeerJS/WebRTC): giocatori, posizioni, chiamata vocale e passaggio dell'host. Testato in Node con rete finta. |
| `src/remote.js` | Gli altri giocatori: corpo, nome, torcia, voce posizionale. |
| `src/layout.js` | Geometria del ceppo e dei box ruotati (testata in Node). |
| `src/avatar.js` | Carica il gorilla (`assets/gorilla.fbx`) e allunga le braccia fino ai controller. Mani segnaposto se manca il file. |
| `src/main.js` | Scena, sessione VR e ciclo di gioco. |
| `tests/locomotion.test.mjs` | Test del movimento. |
| `sw.js`, `manifest.json` | Installazione come app e uso offline. |

I valori da regolare per il "feeling" sono in `DEFAULTS` dentro `src/locomotion.js`:
`releaseScale` (forza del salto), `maxSpeed`, `gravity`, `bodySpheres` (altezza della testa a riposo).

## Computer, stanze e voce

Puntalo con un controller e premi il grilletto:
- **NOME** e **CODICE**: si scrivono con la tastiera sullo schermo. Il codice sono 6 caratteri; chi usa lo stesso codice entra nella stessa stanza.
- **NUOVO CODICE**: ne genera uno casuale da dare agli amici.
- **TURNO**: 1, 2 o 3 (22-02, 00-04, 02-06). Per ora e' solo un'etichetta mostrata agli altri.
- **MICROFONO**: acceso o spento. Al primo ingresso il browser chiede il permesso.
- **ENTRA IN STANZA**: ti collega agli altri senza server nostri. Si sente la voce degli altri dalla loro posizione.

Nome, codice e turno restano salvati sul visore.

Se chi ha creato la stanza esce, nessuno viene scollegato: tra i giocatori rimasti quello con l'id piu' piccolo
riapre la "porta" della stanza, e chi entra dopo si collega a chi era gia' dentro. Funziona anche a catena.
Se la stanza resta vuota, il prossimo che entra con quel codice ne crea una nuova.

Limite noto: il WebRTC puo' non funzionare su alcune reti (es. Wi-Fi di scuole e uffici), perche' non c'e' un server TURN.

## Al buio e torcia

Il magazzino e' quasi completamente buio. **Tasto Y** (controller sinistro): accende e spegne la torcia.
Gli altri giocatori vedono la tua torcia. Fuori dal visore, tasto **F**.

## Personaggio

Il personaggio e' `assets/gorilla.fbx` (10 sfere con scheletro di 11 ossa), vedi [assets/README.md](assets/README.md).

## Spawn

Si parte dentro un grosso ceppo cavo (come lo stump di Forest in Gorilla Tag), sulla piattaforma verde.
Il centro e' `STUMP` in `src/layout.js`. L'apertura guarda verso -Z, cioe' verso la stanza: i due
pezzi di corteccia ai lati sono bassi, quindi si esce scavalcandoli. Si rinasce nel ceppo quando
si entra in VR e se si cade fuori dal mondo.

Vicino allo spawn:
- **Specchio** sulla parete interna del ceppo, davanti a sinistra. E' un riflesso vero: ci vedi il gorilla con la testa.
- **Computer** su una scrivania fuori dal ceppo, a destra dell'apertura. Per ora mostra solo un testo fisso.

## Prossimi passi

- Gomiti e pose piu' naturali per le braccia del gorilla
- Turni di notte: obiettivi, orari e checkpoint
- Il nemico e la tensione: suoni, luci, inseguimenti
- Rotazione e comfort (snap turn)
