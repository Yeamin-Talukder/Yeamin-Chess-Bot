<a href="https://yeamin-chess-bot.netlify.app/">
  <img src="assets/banner.png" alt="Yeamin Chess Bot — a chess AI trained on 10,994 real games to play like one person" width="100%">
</a>

<p align="center">
  <a href="https://yeamin-chess-bot.netlify.app/"><img alt="Play online" src="https://img.shields.io/badge/▶_Play_online-yeamin--chess--bot.netlify.app-2ecc71?style=for-the-badge&labelColor=0d1820"></a>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-0d1820?logo=react&logoColor=61dafb">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-0d1820?logo=typescript&logoColor=3178c6">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-0d1820?logo=vite&logoColor=ffd62e">
  <img alt="Stockfish WASM" src="https://img.shields.io/badge/Stockfish-WebAssembly-0d1820?logo=webassembly&logoColor=654ff0">
  <img alt="scikit-learn" src="https://img.shields.io/badge/scikit--learn-HistGradientBoosting-0d1820?logo=scikitlearn&logoColor=f7931e">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.11-0d1820?logo=python&logoColor=ffd43b">
</p>

<p align="center">
  <a href="#-how-it-works">How it works</a> ·
  <a href="#-results">Results</a> ·
  <a href="#-run-it-locally">Run locally</a> ·
  <a href="#-retrain-the-model-on-your-own-games">Train on your games</a> ·
  <a href="#-project-structure">Project structure</a>
</p>

---

Most chess engines answer *“what is the best move?”*. **Yeamin Chess Bot** answers a different question:

> **“What move would Yeamin play here?”**

It was trained on **10,994 of my own Chess.com games** (321,339 analysed positions). Stockfish finds the playable moves, and a gradient-boosted model trained on my history picks the one I’m most likely to play — my openings, my habits, and sometimes my mistakes. Everything runs **in your browser**: no server, no sign-up.

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="assets/screenshots/home.png" alt="Landing page"><p align="center"><sub><b>Landing page</b> — what the bot is and how well it imitates me</sub></p></td>
    <td width="50%"><img src="assets/screenshots/setup.png" alt="Game setup"><p align="center"><sub><b>Game setup</b> — pick a side, a personality and a strength</sub></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/screenshots/game.png" alt="Game in progress"><p align="center"><sub><b>Playing</b> — the side panel explains every bot move</sub></p></td>
    <td width="50%"><img src="assets/screenshots/game-over.png" alt="Game over dialog"><p align="center"><sub><b>Game over</b> — rematch, change settings, or review the board</sub></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/screenshots/appearance.png" alt="Board and piece settings"><p align="center"><sub><b>Board & pieces</b> — six board themes, two Lichess piece sets</sub></p></td>
    <td width="50%"><img src="assets/screenshots/review.png" alt="Reviewing a past move"><p align="center"><sub><b>Review</b> — step through the game with ← / →</sub></p></td>
  </tr>
</table>

## ✨ Features

- **Plays like a person, not an engine.** The bot re-ranks Stockfish’s candidates by how likely I was to play them.
- **Personality slider.** Five presets from *Pure Engine* (always Stockfish’s first choice) to *Pure Yeamin* (always my most likely move).
- **Strength & speed control.** Search depth 3–18, from instant *Casual* to ~90 s *Classical*.
- **“Why Yeamin played that.”** After every bot move you see its top candidates, their Stockfish rank, and the style model’s probability for each.
- **My real opening repertoire.** 1. e4 → King’s Gambit ideas as White; Modern/Pirc setups (…g6, …d6, …Nf6) as Black.
- **Lichess-quality board.** [Chessground](https://github.com/lichess-org/chessground) with drag-and-drop, click-to-move, legal-move hints, premoves and arrows (right-click drag).
- **Make it yours.** Six board themes, the Lichess *cburnett* and *merida* piece sets, coordinates and move hints on or off. Your choice is saved in the browser.
- **Proper game controls.** Promotion picker, takebacks, step-through review of every move, and a live preview of Yeamin’s openings on the setup screen.
- **Sound.** Move, capture, castle, check and game-end sounds, synthesised in the browser with the Web Audio API (no audio files).
- **Fully client-side.** Stockfish runs as WebAssembly in a Web Worker; the 270-tree model is evaluated in plain TypeScript.
- **Responsive and accessible.** Works on phones, keyboard-navigable, respects *reduced motion*.

| Shortcut | Action |
|---|---|
| <kbd>←</kbd> / <kbd>→</kbd> | Previous / next move |
| <kbd>Home</kbd> / <kbd>End</kbd> | First position / back to the live game |
| <kbd>F</kbd> | Flip the board |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> | Take back your last move |

## 🧠 How it works

```mermaid
flowchart LR
    A[Board position] --> B["Stockfish (WASM)<br/>MultiPV candidates + evals"]
    B --> C["Feature extraction<br/>position + candidate move"]
    C --> D["Style model<br/>P(Yeamin plays this move)"]
    B --> E{"Blend<br/>personality slider"}
    D --> E
    E --> F[Bot plays the move]
```

1. **Stockfish proposes.** A WebAssembly build of Stockfish searches the position with MultiPV and returns up to 15 candidate moves with evaluations. Its *Skill Level* is lowered so weaker, human-looking moves stay in the list.
2. **Features are extracted.** Each candidate is described by the position (material per piece type, material balance, move number, legal-move count, game phase, side to move) and by the move itself (capture, check, castling, promotion, pawn move, moving piece, Stockfish rank, eval and eval drop).
3. **The style model scores.** A `HistGradientBoostingClassifier` estimates the probability that I would play each candidate.
4. **The blend decides.** Each candidate gets
   `score = (1 − s) · (1 / engineRank) + s · styleProbability`,
   where `s` is the personality setting (0 → 1). Moves that drop more than 5 pawns (500 centipawns) versus the best move are not scored by the style model, so the bot can blunder like a human, but not absurdly.

### Human touches

| Behaviour | How |
|---|---|
| Opening repertoire | In the first 5 moves, `e4 / f4 / Nf3` (White) and `g6 / d6 / Nf6` (Black) get a large bonus, unless they lose more than 1.5 pawns. |
| Realistic mistakes | Stockfish runs at Skill Level 5, and moves up to 500 cp worse than the best are still allowed. |
| Recency | During training, games are weighted by age with a one-year half-life, so my recent play matters most. |

## 📊 Results

Evaluated on **held-out games** the model never saw during training. *Top-1* means the bot’s first choice was exactly the move I played.

| Method | Top-1 | Top-3 | MRR |
|---|---:|---:|---:|
| **Yeamin style model** (HistGradientBoosting) | **42.4 %** | **66.3 %** | **0.549** |
| Logistic regression | 38.1 % | 64.3 % | 0.520 |
| Stockfish’s first choice | 36.9 % | 63.3 % | 0.510 |
| Random candidate | 16.5 % | 47.0 % | 0.354 |

- **+5.5 points over Stockfish.** The model predicts my real move more often than simply trusting the engine’s first choice.
- **The ceiling is 74.4 %.** The model chooses among Stockfish’s top 5 candidates, and my real move is in that list in 74.4 % of positions.
- **57.0 % when it can be right.** In positions where my move *is* among the candidates, the model ranks it first 57 % of the time (Stockfish’s first choice: 49.6 %).

<details>
<summary><b>Model and dataset details</b></summary>

| | |
|---|---|
| Games downloaded | 10,994 (Chess.com public API) |
| Positions analysed | 321,339 from 10,983 games, Stockfish depth 10, MultiPV 5 |
| Training rows | one row per (position, candidate); the label is “was this the move I played?” |
| Algorithm | scikit-learn `HistGradientBoostingClassifier` |
| Hyperparameters | learning rate 0.05, max 800 iterations with early stopping (270 trees kept), 127 max leaf nodes, L2 0.1 |
| Class balance | positives weighted 4:1 (one real move per five candidates) |
| Sample weights | `0.5 ^ (age_days / 365)`, floored at 0.1 |
| Split | by game, so no game appears in both training and test |
| Web export | trees serialized to JSON (`yeamin_style_model.json`, ~8 MB) and evaluated in TypeScript |

Charts and full reports are generated by the pipeline:
[model comparison](chess-data/data/phase4/charts/1_model_comparison.png) ·
[feature importance](chess-data/data/phase5/feature_importance/feature_importance.png) ·
[style strength vs. centipawn loss](chess-data/data/phase5/charts/style_strength_vs_cpl.png)

</details>

## 🚀 Run it locally

Requires **Node.js 20.19 or newer**.

```bash
git clone https://github.com/Yeamin-Talukder/Yeamin-Chess-Bot.git
cd Yeamin-Chess-Bot/yeamin-bot-web
npm install
npm run dev
```

Open <http://localhost:5173>. The trained model (`public/models/yeamin_style_model.json`) and Stockfish (`public/stockfish/`) ship with the repo, so nothing else is needed.

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with oxlint |

> **Deploying:** the build is a static site. `public/_redirects` sends every route to `index.html`, so refreshing `/play` works on Netlify.

## 🔁 Retrain the model on your own games

The `chess-data/` folder contains the full Python pipeline. Point it at any Chess.com username to build a bot that plays like that player.

```bash
cd chess-data
pip install -r requirements.txt
```

1. **Set the player.** Edit `config.json`: set `username`, and `stockfish_path` to a local Stockfish binary.
2. **Download games.**
   `python fetch_games.py` downloads monthly PGN archives (incremental; `--force` re-downloads everything).
3. **Analyse every position with Stockfish.**
   `python analyze_positions.py` (resumable, multi-process). For a big archive you can also run `Stockfish_Analysis.ipynb` on Colab and merge the results with `merge_distributed.py`.
4. **Build features and profile the playing style.**
   `python run_phase3_5.py`
5. **Train and evaluate the style model.**
   `python run_phase4.py` prints Top-1/Top-3 against the baselines and writes reports to `data/phase4/`.
6. **Simulate the bot and measure feature importance.**
   `python run_phase5.py`
7. **Export to the web app.**
   `python export_json.py` writes `yeamin-bot-web/public/models/yeamin_style_model.json`.

If you train on another player, also update the opening repertoire in [`YeaminBot.ts`](yeamin-bot-web/src/bot/YeaminBot.ts) and the numbers in [`siteData.ts`](yeamin-bot-web/src/app/siteData.ts).

## 📁 Project structure

```text
Yeamin-Chess-Bot/
├── assets/                     # README banner and screenshots
├── chess-data/                 # Python: data collection, analysis, training
│   ├── fetch_games.py          # Chess.com downloader
│   ├── analyze_positions.py    # Stockfish analysis of every position
│   ├── run_phase3_5.py         # feature engineering + style profiling
│   ├── run_phase4.py           # train / evaluate the style model
│   ├── run_phase5.py           # bot simulation + feature importance
│   ├── export_json.py          # export trees for the browser
│   └── src/                    # pipeline modules
└── yeamin-bot-web/             # React + TypeScript web app
    ├── public/
    │   ├── models/             # exported style model (JSON)
    │   ├── pieces/             # Lichess piece sets (SVG)
    │   └── stockfish/          # Stockfish WASM build
    └── src/
        ├── app/routes/         # LandingPage, PlayPage, TextTestPage
        ├── app/routes/play/    # SetupScreen + Game
        ├── app/appearance.ts   # board themes, piece sets, saved preferences
        ├── app/sound.ts        # Web Audio move sounds
        ├── app/siteData.ts     # metrics shown on the site
        ├── components/chess/   # Chessground wrapper, themed board, pickers
        ├── bot/YeaminBot.ts    # candidate scoring + blending
        ├── engine/             # Stockfish Web Worker wrapper
        └── ml/                 # feature extraction + tree evaluation
```

## ⚠️ Known limitations

- In the browser, time control, ECO code and opening name are not known, so those model features are set to `Unknown`.
- The model was trained on Stockfish’s top 5 candidates; the web app considers up to 15, so lower-ranked moves are slightly outside the training distribution.
- A developer console at `/test` lets you play the bot by typing moves (`e4`, `Nf3`, `reset`, `fen`, `moves`).
- In development (`npm run dev`), `/play?fen=<FEN>` starts a game from any position, which is handy for testing promotions and endgames.

## 🙏 Acknowledgements

- [Stockfish](https://stockfishchess.org/) and [stockfish.js](https://github.com/nmrugg/stockfish.js) for the engine
- [Chessground](https://github.com/lichess-org/chessground) from Lichess for the board
- Piece sets from [Lichess](https://github.com/lichess-org/lila/blob/master/COPYING.md): *cburnett* by Colin M.L. Burnett and *merida* by Armando Hernandez Marroquin, both GPLv2+ (in `yeamin-bot-web/public/pieces/`)
- [chess.js](https://github.com/jhlywa/chess.js) for move generation and validation
- [python-chess](https://python-chess.readthedocs.io/) and [scikit-learn](https://scikit-learn.org/) for the training pipeline
- Chess.com’s public API for game archives
