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
