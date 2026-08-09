# Disney Archive — TMDB

Catalogo front-end in HTML/CSS/JS che usa direttamente la TMDB API per caricare:

- copertine/poster
- backdrop
- trama
- voto
- anno
- generi
- cast
- trailer YouTube
- società di produzione

## Avvio

1. Apri `app.js`.
2. Sostituisci:

```js
const TMDB_TOKEN = "INSERISCI_QUI_LA_TUA_TMDB_READ_ACCESS_TOKEN";
```

con il tuo **TMDB API Read Access Token**.

3. Avvia il progetto con un server locale, ad esempio VS Code + Live Server.
4. Apri `index.html`.

## Categorie incluse

- Tutti
- Film
- Serie
- Animazione
- Live action
- Pixar

Il catalogo usa i company ID TMDB per Walt Disney Pictures, Pixar Animation Studios,
Walt Disney Animation Studios, Disney Television Animation e DisneyToon Studios.

## Nota importante sulla sicurezza

Questa versione è volutamente solo front-end, quindi il token viene inserito nel browser.
Per un progetto pubblico non è la soluzione più sicura: è meglio spostare le chiamate TMDB
su un piccolo backend/serverless endpoint e non esporre il token nel client.

## TMDB

This product uses the TMDB API but is not endorsed or certified by TMDB.
https://www.themoviedb.org/
