import { Link } from 'react-router-dom';
import {
    ArrowRight, Brain, ChartColumn, Crosshair, Database, Gamepad2, Layers, SlidersHorizontal, Swords, Terminal,
} from 'lucide-react';
import { GithubIcon } from '../../components/GithubIcon';
import { DATASET, METRICS, REPO_URL, fmtInt } from '../siteData';
import './LandingPage.css';

const STATS = [
    { value: fmtInt(DATASET.games), label: 'Real games', Icon: Gamepad2 },
    { value: fmtInt(DATASET.positions), label: 'Positions learned', Icon: Database },
    { value: `${METRICS.model.top1}%`, label: 'Exact-move match', Icon: Crosshair },
    { value: `+${(METRICS.model.top1 - METRICS.stockfish.top1).toFixed(1)} pts`, label: 'Over Stockfish', Icon: ChartColumn },
];

const STEPS = [
    {
        Icon: Layers,
        title: 'Stockfish proposes',
        desc: 'Stockfish runs in your browser (WebAssembly) with MultiPV and returns the top candidate moves with their evaluations.',
    },
    {
        Icon: Database,
        title: 'Features are extracted',
        desc: 'Each candidate is described by the position (material, game phase, mobility) and the move itself (capture, check, piece, eval drop).',
    },
    {
        Icon: Brain,
        title: 'The style model scores',
        desc: 'A gradient-boosted tree model trained on Yeamin’s games estimates how likely he is to play each candidate.',
    },
    {
        Icon: SlidersHorizontal,
        title: 'You choose the blend',
        desc: 'The personality slider mixes engine rank with style probability — from pure Stockfish to pure Yeamin.',
    },
];

const COMPARISON = [
    { name: 'Yeamin style model', top1: METRICS.model.top1, top3: METRICS.model.top3, highlight: true },
    { name: 'Logistic regression', top1: METRICS.logisticRegression.top1, top3: METRICS.logisticRegression.top3 },
    { name: 'Stockfish’s first choice', top1: METRICS.stockfish.top1, top3: METRICS.stockfish.top3 },
    { name: 'Random candidate', top1: METRICS.random.top1, top3: METRICS.random.top3 },
];

const TECH = ['Stockfish (WASM)', 'scikit-learn HistGradientBoosting', 'React 19 + TypeScript', 'Vite', 'chess.js', 'Chessground'];

// Decorative board: the position after 1. e4 — Yeamin's favourite first move.
const BOARD_PATTERN = [
    ['♜', '♞', '♝', '♛', '♚', '♝', '♞', '♜'],
    ['♟', '♟', '♟', '♟', '♟', '♟', '♟', '♟'],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '♙', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['♙', '♙', '♙', '♙', '', '♙', '♙', '♙'],
    ['♖', '♘', '♗', '♕', '♔', '♗', '♘', '♖'],
];

function DecoBoard() {
    return (
        <div className="deco-board" aria-hidden="true">
            {BOARD_PATTERN.map((row, ri) =>
                row.map((piece, fi) => (
                    <div
                        key={`${ri}-${fi}`}
                        className={`deco-sq ${(ri + fi) % 2 === 0 ? 'sq-light' : 'sq-dark'} ${ri === 4 && fi === 4 ? 'sq-last' : ''} ${ri === 6 && fi === 4 ? 'sq-last' : ''}`}
                    >
                        {piece && <span className={`deco-piece ${ri < 2 ? 'piece-black' : 'piece-white'}`}>{piece}</span>}
                    </div>
                ))
            )}
        </div>
    );
}

export function LandingPage() {
    return (
        <div className="landing-root">
            {/* ── Nav ── */}
            <header className="lp-nav">
                <Link to="/" className="lp-logo" aria-label="Yeamin Chess Bot home">
                    <img src="/favicon.svg" alt="" width={26} height={26} />
                    <span>Yeamin Chess Bot</span>
                </Link>
                <nav className="lp-nav-links" aria-label="Sections">
                    <a href="#how">How it works</a>
                    <a href="#performance">Results</a>
                    <a href={REPO_URL} target="_blank" rel="noreferrer" className="lp-nav-gh">
                        <GithubIcon size={16} /> <span>GitHub</span>
                    </a>
                </nav>
                <Link to="/play" className="lp-nav-play">Play</Link>
            </header>

            {/* ── Hero ── */}
            <section className="hero-section">
                <div className="hero-content">
                    <div className="hero-badge">
                        <span className="badge-dot" />
                        Stockfish + machine learning, running in your browser
                    </div>
                    <h1 className="hero-title">
                        Play against<br />
                        <span className="hero-name-highlight">Yeamin’s</span> chess style
                    </h1>
                    <p className="hero-desc">
                        A chess bot trained on {fmtInt(DATASET.games)} of one player’s real Chess.com games.
                        It doesn’t look for the best move — it looks for <em>the move Yeamin would play</em>,
                        including his openings, his habits and his mistakes.
                    </p>
                    <div className="hero-ctas">
                        <Link to="/play" className="cta-primary">
                            <Swords size={18} aria-hidden="true" />
                            <span>Play now</span>
                            <ArrowRight size={18} className="cta-arrow" aria-hidden="true" />
                        </Link>
                        <a href="#how" className="cta-secondary">How it works</a>
                    </div>
                    <p className="hero-note">No sign-up. Everything runs locally in your browser.</p>
                </div>

                <div className="hero-visual">
                    <div className="hero-board-glow" />
                    <DecoBoard />
                    <div className="hero-board-caption">
                        <span className="caption-move">1. e4</span>
                        <span>Yeamin’s first move as White, every time</span>
                    </div>
                </div>
            </section>

            {/* ── Stats ── */}
            <section className="stats-section" aria-label="Key numbers">
                {STATS.map(({ value, label, Icon }) => (
                    <div key={label} className="stat-card">
                        <Icon size={20} className="stat-icon" aria-hidden="true" />
                        <span className="stat-value">{value}</span>
                        <span className="stat-label">{label}</span>
                    </div>
                ))}
            </section>

            {/* ── How it works ── */}
            <section className="features-section" id="how">
                <div className="section-header">
                    <p className="section-eyebrow">How it works</p>
                    <h2 className="section-title">Every move goes through four steps</h2>
                    <p className="section-sub">Engine strength decides what is playable. Yeamin’s history decides what gets played.</p>
                </div>
                <ol className="steps-grid">
                    {STEPS.map(({ Icon, title, desc }, i) => (
                        <li key={title} className="step-card">
                            <div className="step-top">
                                <span className="step-num">{i + 1}</span>
                                <Icon size={20} className="step-icon" aria-hidden="true" />
                            </div>
                            <h3 className="feature-title">{title}</h3>
                            <p className="feature-desc">{desc}</p>
                        </li>
                    ))}
                </ol>
            </section>

            {/* ── Model performance ── */}
            <section className="perf-section" id="performance">
                <div className="perf-content">
                    <div className="section-header">
                        <p className="section-eyebrow">Results</p>
                        <h2 className="section-title">How often does it pick Yeamin’s real move?</h2>
                        <p className="section-sub">
                            Measured on held-out games the model never saw. “Top-1” means the bot’s first choice
                            was exactly the move Yeamin played.
                        </p>
                    </div>

                    <div className="perf-table" role="table" aria-label="Move-match accuracy by method">
                        <div className="perf-head" role="row">
                            <span role="columnheader">Method</span>
                            <span role="columnheader">Top-1 match</span>
                            <span role="columnheader" className="perf-col-top3">Top-3</span>
                        </div>
                        {COMPARISON.map(m => (
                            <div key={m.name} className={`perf-row ${m.highlight ? 'perf-row-hl' : ''}`} role="row">
                                <span className="perf-name" role="cell">{m.name}</span>
                                <span className="perf-bar-cell" role="cell">
                                    <span className="perf-bar-wrap">
                                        <span className="perf-bar" style={{ width: `${(m.top1 / METRICS.candidateCoverage) * 100}%` }} />
                                    </span>
                                    <span className="perf-value">{m.top1.toFixed(1)}%</span>
                                </span>
                                <span className="perf-top3 perf-col-top3" role="cell">{m.top3.toFixed(1)}%</span>
                            </div>
                        ))}
                    </div>

                    <p className="perf-footnote">
                        Bars are scaled to {METRICS.candidateCoverage}% — the share of positions where Yeamin’s real move
                        is among Stockfish’s top 5 candidates, which is the most any re-ranker can reach.
                        When his move <em>is</em> in that list, the model picks it first {METRICS.conditionalTop1}% of the time.
                    </p>
                </div>
            </section>

            {/* ── Tech ── */}
            <section className="tech-section">
                <p className="tech-label">Built with</p>
                <div className="tech-chips">
                    {TECH.map(t => (
                        <span key={t} className="tech-chip">{t}</span>
                    ))}
                </div>
            </section>

            {/* ── Footer CTA ── */}
            <section className="footer-cta">
                <h2 className="footer-title">Think you can beat him?</h2>
                <p className="footer-sub">Pick a side, set the personality, and find out.</p>
                <Link to="/play" className="cta-primary large-cta">
                    <Swords size={20} aria-hidden="true" />
                    Start a game
                </Link>
            </section>

            <footer className="lp-footer">
                <span>Yeamin Chess Bot</span>
                <div className="lp-footer-links">
                    <a href={REPO_URL} target="_blank" rel="noreferrer"><GithubIcon size={14} /> Source</a>
                    <Link to="/test"><Terminal size={14} aria-hidden="true" /> Text tester</Link>
                </div>
            </footer>
        </div>
    );
}
