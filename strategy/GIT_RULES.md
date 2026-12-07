# Regole GitHub – Digital Strategist EchoesWars

## 1. A cosa serve la cartella `strategy/`

La documentazione dei Digital Strategist è già pronta su Drive. La cartella `strategy/` serve a portarla nella repo, accanto a `frontend/` e `backend/`, così tutto il progetto vive in un unico posto e finisce nello ZIP di consegna.

Le sottocartelle seguono i punti del brief: **ogni casella è una richiesta del brief**. Se una casella resta vuota, manca qualcosa.

## 2. Cosa va in ogni cartella

**`01-ricerca/`**
- [ ] Buyer persona
- [ ] Analisi dei competitor

**`02-lore/`**
- [ ] Lore e ambientazione

**`03-carte/`**
- [ ] Processo di creazione delle carte con l'AI (strumenti, prompt): illustrazioni, nomi, testi descrittivi, grafica della carta
- [ ] Elenco delle carte con nomi, testi e statistiche

**`04-brand/`**
- [ ] Nome del gioco
- [ ] Logo
- [ ] Visual identity

**`05-comunicazione/`**
- [ ] Tone of voice (TOV)
- [ ] Linee editoriali
- [ ] Piano editoriale (PED)

**`06-modello-economico/`**
- [ ] Come si ottengono i crediti in fase 1
- [ ] Rarità delle carte (TIER)
- [ ] Contenuto dei pacchetti (quante carte per ogni TIER) e prezzo in crediti
- [ ] Conversione crediti / moneta reale (fase 2, dal mese 13)
- [ ] Redditività a 12, 24 e 48 mesi
- [ ] Costi di sviluppo del portale (architettura, design, SEO, motore di gioco)
- [ ] Modello di monetizzazione e break-even al mese 48

**`07-testi-portale/`**
- [ ] Regolamento del gioco per i giocatori (anche le eventuali modalità aggiuntive)
- [ ] Testi del portale, con ottimizzazione SEO
- [ ] Off-page SEO (in collaborazione con il frontend)

**`08-lancio-community/`**
- [ ] Strategia di lancio
- [ ] Costruzione della community (Instagram, TikTok, YouTube; eventualmente Twitch, Discord, Reddit)

**`09-campagna-paid/`**
- [ ] Campagna paid (Meta Ads, Google Ads, TikTok Ads o altri canali adatti al target)
- [ ] Obiettivo di 5.000 utenti nei primi 3 mesi e 50.000 registrati al mese 24, con le proiezioni
- [ ] Budget della campagna

**Lavoro in più:** se avete fatto altro, aggiungete una cartella con il numero successivo (es. `10-video-trailer/`) e scrivetela nell'indice.

**Ricordate:** il brief chiede di **motivare ogni scelta** (valori, quantità, prezzi). Le motivazioni devono stare nei documenti.

## 3. Formati e nomi dei file

| Su Drive | Da caricare come |
| --- | --- |
| Documento Google | `.md` (File → Scarica → Markdown) oppure PDF se l'impaginazione conta |
| Foglio Google | `.xlsx` |
| Presentazione Google / Canva | PDF |
| Logo | `.svg` e `.png` |
| Immagini | `.webp` o `.png`, compresse |

- **Nomi dei file** in minuscolo, con i trattini, senza spazi né accenti: `buyer-persona.md`, `ped-gennaio.pdf`.
- **Testi in due lingue:** un file per lingua, con `-it` / `-en` (es. `faq-it.md`, `faq-en.md`).
- **Niente solo link** a Drive o Canva: lo ZIP deve funzionare da solo. Il link si può aggiungere come riferimento.
- **File pesanti:** dal sito di GitHub si caricano file fino a 25 MB, e GitHub rifiuta comunque i file oltre i 100 MB. I video si consegnano come link o in versione leggera.

## 4. Come caricare

1. Lavorate sul branch **`strategy`** (mai su `main`, `frontend` o `backend`).
2. Caricate i file nella cartella giusta. Dal sito di GitHub: aprite la cartella → **Add file → Upload files**.
3. Messaggio del commit in italiano con `docs:` (es. `docs: aggiunte le buyer persona`).
4. Non toccate `frontend/` e `backend/`.
