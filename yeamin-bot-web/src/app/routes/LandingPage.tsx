import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight, Brain, Check, ChartColumn, ChevronDown, Code2, Crosshair, Database, Gamepad2, Gauge, History,
    Layers, Lightbulb, Menu, Palette, ShieldCheck, SlidersHorizontal, Swords, Terminal, X,
} from 'lucide-react';
import { GithubIcon } from '../../components/GithubIcon';
import { OpeningPreview } from '../../components/chess/OpeningPreview';
import { DATASET, FAQ, METRICS, REPO_URL, fmtInt } from '../siteData';
import { usePageMeta } from '../usePageMeta';
import './LandingPage.css';

// ─── Content ────────────────────────────────────────────────────────────────

const STATS = [
    { value: DATASET.games, label: 'Real games learned', Icon: Gamepad2 },
    { value: DATASET.positions, label: 'Positions analysed', Icon: Database },
    { value: METRICS.model.top1, decimals: 1, suffix: '%', label: 'Exact-move match', Icon: Crosshair },
    { value: METRICS.model.top1 - METRICS.stockfish.top1, decimals: 1, prefix: '+', suffix: ' pts', label: 'Better than Stockfish at predicting him', Icon: ChartColumn },
];

const STEPS = [
    { Icon: Layers, title: 'Stockfish proposes', desc: 'Stockfish runs in your browser (WebAssembly) and returns the top candidate moves with evaluations.' },
    { Icon: Database, title: 'Features are extracted', desc: 'Each candidate is described by the position (material, phase, mobility) and the move (capture, check, piece, eval drop).' },
    { Icon: Brain, title: 'The style model scores', desc: 'A gradient-boosted model trained on Yeamin’s games estimates how likely he is to play each candidate.' },
    { Icon: SlidersHorizontal, title: 'You choose the blend', desc: 'The personality slider mixes engine rank with style probability — from pure Stockfish to pure Yeamin.' },
];

const FEATURES = [
    { Icon: Lightbulb, title: 'It explains itself', desc: 'After every move the bot shows its top candidates, their engine rank and how likely Yeamin was to play each one.' },
    { Icon: SlidersHorizontal, title: 'Five personalities', desc: 'From Pure Engine to Pure Yeamin. Turn the human side up and watch the blunders become more… human.' },
    { Icon: Gauge, title: 'Any strength', desc: 'Search depth 3 to 18: an instant casual game or a deep classical one at about 90 seconds a move.' },
    { Icon: History, title: 'Takebacks & review', desc: 'Undo a slip, then step through the whole game move by move with the arrow keys.' },
    { Icon: Palette, title: 'Your board, your pieces', desc: 'Six board themes and the Lichess cburnett and merida piece sets, plus sounds, premoves and arrows.' },
    { Icon: ShieldCheck, title: 'Private by design', desc: 'No account and no server. The engine and the model run on your device; nothing about your games is uploaded.' },
];

const COMPARISON = [
    { name: 'Yeamin style model', top1: METRICS.model.top1, top3: METRICS.model.top3, highlight: true },
    { name: 'Logistic regression', top1: METRICS.logisticRegression.top1, top3: METRICS.logisticRegression.top3 },
    { name: 'Stockfish’s first choice', top1: METRICS.stockfish.top1, top3: METRICS.stockfish.top3 },
    { name: 'Random candidate', top1: METRICS.random.top1, top3: METRICS.random.top3 },
];

const TECH = ['Stockfish (WASM)', 'scikit-learn', 'React 19', 'TypeScript', 'Vite', 'chess.js', 'Chessground'];

// A real bot game: 1.e4 d6 2.Nf3 Nf6 3.Bc4 g6 4.O-O Nxe4 (Yeamin's Pirc setup).
const HERO_LINE = ['e4', 'd6', 'Nf3', 'Nf6', 'Bc4', 'g6', 'O-O', 'Nxe4'];

const NAV = [
    { href: '#how', label: 'How it works' },
    { href: '#features', label: 'Features' },
    { href: '#results', label: 'Results' },
    { href: '#faq', label: 'FAQ' },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Fade sections in as they scroll into view. */
function useReveal() {
    useEffect(() => {
        const els = document.querySelectorAll<HTMLElement>('.reveal');
        if (!('IntersectionObserver' in window)) {
            els.forEach(el => el.classList.add('is-visible'));
            return;
        }
        const io = new IntersectionObserver(entries => {
            for (const e of entries) {
                if (e.isIntersecting) {
                    e.target.classList.add('is-visible');
                    io.unobserve(e.target);
                }
            }
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
        els.forEach(el => io.observe(el));
        return () => io.disconnect();
    }, []);
}

function CountUp({ value, decimals = 0, prefix = '', suffix = '' }: { value: number; decimals?: number; prefix?: string; suffix?: string }) {
    const ref = useRef<HTMLSpanElement>(null);
    const [shown, setShown] = useState(value); // render the real number first (SEO, no-JS)
    useEffect(() => {
        const el = ref.current;
        if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
        // Already on screen at load: keep the real number rather than flashing to 0.
        if (el.getBoundingClientRect().top < window.innerHeight) return;
        setShown(0);
        let raf = 0;
        const io = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            io.disconnect();
            const t0 = performance.now();
            const tick = (t: number) => {
                const p = Math.min(1, (t - t0) / 1200);
                setShown(value * (1 - Math.pow(1 - p, 3)));
                if (p < 1) raf = requestAnimationFrame(tick);
            };
            raf = requestAnimationFrame(tick);
        }, { threshold: 0.5 });
        io.observe(el);
        return () => { io.disconnect(); cancelAnimationFrame(raf); };
    }, [value]);
    const text = decimals ? shown.toFixed(decimals) : fmtInt(Math.round(shown));
    return <span ref={ref}>{prefix}{text}{suffix}</span>;
}

// ─── Page ───────────────────────────────────────────────────────────────────

export function LandingPage() {
    usePageMeta({
        title: 'Yeamin Chess Bot — Play Chess Against a Human-Like AI',
        description: 'Play free online chess against an AI trained on 10,994 real games. Stockfish finds the moves; machine learning picks the one a real player would choose.',
        path: '/',
    });
    useReveal();
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <div className="landing-root">
            <a href="#main" className="skip-link">Skip to content</a>

            {/* ── Nav ── */}
            <header className="lp-nav-wrap">
                <div className="lp-nav">
                    <Link to="/" className="lp-logo" aria-label="Yeamin Chess Bot home">
                        <img src="/favicon.svg" alt="" width={28} height={28} />
                        <span>Yeamin Chess Bot</span>
                    </Link>
                    <nav className="lp-nav-links" aria-label="Main">
                        {NAV.map(n => <a key={n.href} href={n.href}>{n.label}</a>)}
                    </nav>
                    <div className="lp-nav-actions">
                        <a href={REPO_URL} target="_blank" rel="noreferrer" className="lp-icon-link" aria-label="Source code on GitHub">
                            <GithubIcon size={18} />
                        </a>
                        <Link to="/play" className="lp-nav-play">Play</Link>
                        <button
                            className="lp-menu-btn"
                            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                            aria-expanded={menuOpen}
                            aria-controls="lp-mobile-menu"
                            onClick={() => setMenuOpen(o => !o)}
                        >
                            {menuOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                    </div>
                </div>
                {menuOpen && (
                    <nav id="lp-mobile-menu" className="lp-mobile-menu" aria-label="Mobile">
                        {NAV.map(n => <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>{n.label}</a>)}
                        <a href={REPO_URL} target="_blank" rel="noreferrer"><GithubIcon size={16} /> GitHub</a>
                    </nav>
                )}
            </header>

            <main id="main">
                {/* ── Hero ── */}
                <section className="hero-section" aria-labelledby="hero-title">
                    <div className="hero-content">
                        <p className="hero-badge">
                            <span className="badge-dot" aria-hidden="true" />
                            Stockfish + machine learning, in your browser
                        </p>
                        <h1 className="hero-title" id="hero-title">
                            Play chess against <span className="hero-name-highlight">Yeamin’s</span> style
                        </h1>
                        <p className="hero-desc">
                            A free chess bot trained on {fmtInt(DATASET.games)} of one player’s real Chess.com games.
                            It doesn’t look for the best move — it looks for <strong>the move Yeamin would play</strong>,
                            including his openings, his habits and his mistakes.
                        </p>
                        <div className="hero-ctas">
                            <Link to="/play" className="cta-primary">
                                <Swords size={18} aria-hidden="true" />
                                <span>Play now — it’s free</span>
                                <ArrowRight size={18} className="cta-arrow" aria-hidden="true" />
                            </Link>
                            <a href="#how" className="cta-secondary">How it works</a>
                        </div>
                        <ul className="hero-trust" aria-label="Highlights">
                            {['No sign-up', 'Runs on your device', 'Open source'].map(t => (
                                <li key={t}><Check size={15} aria-hidden="true" /> {t}</li>
                            ))}
                        </ul>
                    </div>

                    <div className="hero-visual">
                        <div className="hero-board-glow" aria-hidden="true" />
                        <div className="hero-board" role="img" aria-label="Animated chess board replaying a real Yeamin Bot game: 1. e4 d6 2. Nf3 Nf6 3. Bc4 g6 4. O-O Nxe4">
                            <OpeningPreview moves={HERO_LINE} orientation="white" stepMs={1100} />
                        </div>
                        <div className="hero-card" aria-hidden="true">
                            <p className="hero-card-title">Why Yeamin played <span>Nxe4</span></p>
                            <div className="hero-card-row on"><b>Nxe4</b><span>Stockfish #1 · picked</span><Check size={14} /></div>
                            <div className="hero-card-row"><b>c6</b><span>Stockfish #2</span></div>
                            <div className="hero-card-row"><b>Bg7</b><span>Stockfish #3</span></div>
                        </div>
                        <div className="hero-chip" aria-hidden="true">
                            <Crosshair size={14} /> {METRICS.model.top1}% exact-move match
                        </div>
                    </div>
                </section>

                {/* ── Stats ── */}
                <section className="stats-section reveal" aria-label="Key numbers">
                    {STATS.map(({ Icon, label, ...n }) => (
                        <div key={label} className="stat-card">
                            <Icon size={20} className="stat-icon" aria-hidden="true" />
                            <span className="stat-value"><CountUp {...n} /></span>
                            <span className="stat-label">{label}</span>
                        </div>
                    ))}
                </section>

                {/* ── How it works ── */}
                <section className="lp-section" id="how" aria-labelledby="how-title">
                    <div className="section-header reveal">
                        <p className="section-eyebrow">How it works</p>
                        <h2 className="section-title" id="how-title">Every move goes through four steps</h2>
                        <p className="section-sub">Engine strength decides what is playable. Yeamin’s history decides what gets played.</p>
                    </div>
                    <ol className="steps-grid">
                        {STEPS.map(({ Icon, title, desc }, i) => (
                            <li key={title} className="step-card reveal" style={{ transitionDelay: `${i * 80}ms` }}>
                                <div className="step-top">
                                    <span className="step-num">{i + 1}</span>
                                    <Icon size={20} className="step-icon" aria-hidden="true" />
                                </div>
                                <h3 className="card-title">{title}</h3>
                                <p className="card-desc">{desc}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                {/* ── Features ── */}
                <section className="lp-section" id="features" aria-labelledby="features-title">
                    <div className="section-header reveal">
                        <p className="section-eyebrow">Features</p>
                        <h2 className="section-title" id="features-title">Built for real games, not just demos</h2>
                        <p className="section-sub">Everything you’d expect from a good chess site, plus a bot that tells you what it was thinking.</p>
                    </div>
                    <div className="features-grid">
                        {FEATURES.map(({ Icon, title, desc }, i) => (
                            <article key={title} className="feature-card reveal" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
                                <span className="feature-icon"><Icon size={22} aria-hidden="true" /></span>
                                <h3 className="card-title">{title}</h3>
                                <p className="card-desc">{desc}</p>
                            </article>
                        ))}
                    </div>
                </section>

                {/* ── Results ── */}
                <section className="perf-section" id="results" aria-labelledby="results-title">
                    <div className="perf-content">
                        <div className="section-header reveal">
                            <p className="section-eyebrow">Results</p>
                            <h2 className="section-title" id="results-title">How often does it pick Yeamin’s real move?</h2>
                            <p className="section-sub">
                                Measured on held-out games the model never saw. “Top-1” means the bot’s first choice
                                was exactly the move Yeamin played.
                            </p>
                        </div>

                        <table className="perf-table reveal">
                            <caption className="sr-only">Move-match accuracy by method on held-out games</caption>
                            <thead>
                                <tr>
                                    <th scope="col">Method</th>
                                    <th scope="col">Top-1 match</th>
                                    <th scope="col" className="perf-col-top3">Top-3</th>
                                </tr>
                            </thead>
                            <tbody>
                                {COMPARISON.map(m => (
                                    <tr key={m.name} className={m.highlight ? 'perf-row-hl' : ''}>
                                        <th scope="row" className="perf-name">{m.name}</th>
                                        <td>
                                            <span className="perf-bar-cell">
                                                <span className="perf-bar-wrap" aria-hidden="true">
                                                    <span className="perf-bar" style={{ width: `${(m.top1 / METRICS.candidateCoverage) * 100}%` }} />
                                                </span>
                                                <span className="perf-value">{m.top1.toFixed(1)}%</span>
                                            </span>
                                        </td>
                                        <td className="perf-top3 perf-col-top3">{m.top3.toFixed(1)}%</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <p className="perf-footnote reveal">
                            Bars are scaled to {METRICS.candidateCoverage}% — the share of positions where Yeamin’s real move
                            is among Stockfish’s top 5 candidates, which is the most any re-ranker can reach.
                            When his move <em>is</em> in that list, the model picks it first {METRICS.conditionalTop1}% of the time.
                        </p>
                    </div>
                </section>

                {/* ── FAQ ── */}
                <section className="lp-section faq-section" id="faq" aria-labelledby="faq-title">
                    <div className="section-header reveal">
                        <p className="section-eyebrow">FAQ</p>
                        <h2 className="section-title" id="faq-title">Questions, answered</h2>
                    </div>
                    <div className="faq-list reveal">
                        {FAQ.map((f, i) => (
                            <details key={f.q} className="faq-item" open={i === 0}>
                                <summary>
                                    <h3>{f.q}</h3>
                                    <ChevronDown size={18} className="faq-chevron" aria-hidden="true" />
                                </summary>
                                <p>{f.a}</p>
                            </details>
                        ))}
                    </div>
                </section>

                {/* ── Open source ── */}
                <section className="lp-section">
                    <div className="oss-card reveal">
                        <div className="oss-text">
                            <span className="oss-icon"><Code2 size={22} aria-hidden="true" /></span>
                            <div>
                                <h2 className="oss-title">Build a bot from your own games</h2>
                                <p className="oss-desc">
                                    The whole pipeline is open source: download any Chess.com player’s games, analyse them
                                    with Stockfish, train the style model and drop it into this web app.
                                </p>
                            </div>
                        </div>
                        <a href={REPO_URL} target="_blank" rel="noreferrer" className="cta-secondary oss-btn">
                            <GithubIcon size={18} /> View on GitHub
                        </a>
                    </div>
                    <div className="tech-chips reveal" aria-label="Built with">
                        {TECH.map(t => <span key={t} className="tech-chip">{t}</span>)}
                    </div>
                </section>

                {/* ── Final CTA ── */}
                <section className="footer-cta" aria-labelledby="cta-title">
                    <div className="reveal">
                        <h2 className="footer-title" id="cta-title">Think you can beat him?</h2>
                        <p className="footer-sub">Pick a side, set the personality, and find out. No sign-up needed.</p>
                        <Link to="/play" className="cta-primary large-cta">
                            <Swords size={20} aria-hidden="true" />
                            Start a game
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="lp-footer">
                <div className="lp-footer-brand">
                    <Link to="/" className="lp-logo">
                        <img src="/favicon.svg" alt="" width={24} height={24} />
                        <span>Yeamin Chess Bot</span>
                    </Link>
                    <p>A chess AI that plays like one person. Free and open source.</p>
                </div>
                <nav className="lp-footer-col" aria-label="Product">
                    <h2>Play</h2>
                    <Link to="/play">New game</Link>
                    <a href="#how">How it works</a>
                    <a href="#results">Results</a>
                    <a href="#faq">FAQ</a>
                </nav>
                <nav className="lp-footer-col" aria-label="Project">
                    <h2>Project</h2>
                    <a href={REPO_URL} target="_blank" rel="noreferrer">Source code</a>
                    <a href={`${REPO_URL}#-retrain-the-model-on-your-own-games`} target="_blank" rel="noreferrer">Train on your games</a>
                    <Link to="/test"><Terminal size={13} aria-hidden="true" /> Text tester</Link>
                </nav>
                <p className="lp-footer-credit">
                    Board by Chessground, pieces from Lichess (GPLv2+), engine by Stockfish.
                </p>
            </footer>
        </div>
    );
}
