// Single source of truth for numbers shown on the site.
// Values come from chess-data/data/phase4/experiments/results.csv (held-out test set).

export const REPO_URL = 'https://github.com/Yeamin-Talukder/Yeamin-Chess-Bot';

export const DATASET = {
    games: 10_994,
    positions: 321_339,
};

export const METRICS = {
    model: { top1: 42.4, top3: 66.3, mrr: 0.549 },
    stockfish: { top1: 36.9, top3: 63.3 },
    logisticRegression: { top1: 38.1, top3: 64.3 },
    random: { top1: 16.5, top3: 47.0 },
    /** Share of positions where the real move is among Stockfish's top 5 candidates — the ceiling for any re-ranker. */
    candidateCoverage: 74.4,
    /** Top-1 accuracy restricted to positions where the real move is one of the candidates. */
    conditionalTop1: 57.0,
};

export const fmtInt = (n: number) => n.toLocaleString('en-US');

/**
 * FAQ shown on the landing page. Keep this text identical to the FAQPage JSON-LD in index.html —
 * Google requires structured-data answers to match what's visible on the page.
 */
export const FAQ: { q: string; a: string }[] = [
    {
        q: 'Is Yeamin Chess Bot free? Do I need an account?',
        a: 'Yes, it is free and needs no sign-up. The chess engine and the style model run in your browser.',
    },
    {
        q: 'How is it different from playing against Stockfish?',
        a: 'Stockfish picks the objectively best move. This bot uses Stockfish to find candidate moves, then a machine-learning model trained on 10,994 of Yeamin\'s games picks the one he would most likely play. It matches his real move 42.4% of the time, compared with 36.9% for Stockfish\'s first choice.',
    },
    {
        q: 'How strong is the bot?',
        a: 'You choose. Search depth ranges from 3 (instant) to 18 (about 90 seconds per move), and the personality slider sets how often it plays the engine\'s best move versus Yeamin\'s most likely move, mistakes included.',
    },
    {
        q: 'Does it work on phones?',
        a: 'Yes. The site works on phones, tablets and desktops. After the page loads, every move is calculated on your device, with no server round-trip.',
    },
    {
        q: 'Can I make a bot that plays like me?',
        a: 'Yes. The project is open source. Its Python pipeline downloads any Chess.com player\'s games, analyses them with Stockfish, trains the style model and exports it to the web app.',
    },
];
