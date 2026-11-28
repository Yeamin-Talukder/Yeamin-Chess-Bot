import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Gauge, History, Lightbulb, Palette, Play, Shuffle, Sparkles, Swords, Undo2, Zap } from 'lucide-react';
import { themeById, themeVars, usePrefs } from '../../appearance';
import { playSound } from '../../sound';
import { AppearancePicker } from '../../../components/chess/AppearancePicker';
import { OpeningPreview } from '../../../components/chess/OpeningPreview';
import { PieceImg } from '../../../components/chess/PieceImg';
import {
    DEPTH_SPECTRUM, PREVIEW_LINES, STYLE_PRESETS, getThinkTime,
    type GameSettings, type SideChoice,
} from './shared';
import './SetupScreen.css';

const SIDES: { id: SideChoice; label: string; hint: string }[] = [
    { id: 'white', label: 'White', hint: 'You move first' },
    { id: 'random', label: 'Random', hint: 'Toss a coin' },
    { id: 'black', label: 'Black', hint: 'Face his gambit' },
];

const PERKS = [
    { Icon: Lightbulb, label: 'Explains every move' },
    { Icon: Undo2, label: 'Takebacks' },
    { Icon: History, label: 'Move-by-move review' },
    { Icon: Zap, label: 'Premoves' },
];

/** Stagger helper for the entrance animation. */
const enter = (i: number) => ({ '--i': i } as CSSProperties);

export function SetupScreen({ initial, onStart }: { initial?: GameSettings; onStart: (s: GameSettings) => void }) {
    const prefs = usePrefs();
    const [side, setSide] = useState<SideChoice>(initial?.side ?? 'white');
    const [styleIdx, setStyleIdx] = useState(() => {
        const i = STYLE_PRESETS.findIndex(p => p.value === initial?.styleStrength);
        return i >= 0 ? i : 3;
    });
    const [depth, setDepth] = useState(initial?.depth ?? 10);
    const [hoverStyle, setHoverStyle] = useState<number | null>(null);
    const [launching, setLaunching] = useState(false);

    const preset = STYLE_PRESETS[styleIdx];
    const previewStyle = hoverStyle !== null ? STYLE_PRESETS[hoverStyle] : preset;
    const thinkTime = getThinkTime(depth, preset.value);
    const depthPct = ((depth - 3) / (18 - 3)) * 100;
    const activeZone = DEPTH_SPECTRUM.reduce((best, z) => (Math.abs(z.depth - depth) < Math.abs(best.depth - depth) ? z : best));
    const line = PREVIEW_LINES[side];
    const PreviewIcon = previewStyle.Icon;

    const start = () => {
        if (launching) return;
        const playerColor = side === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : side;
        setLaunching(true);
        playSound('start');
        // Let the button's launch animation play before switching screens.
        setTimeout(() => onStart({ side, playerColor, styleStrength: preset.value, depth }), 260);
    };

    return (
        <div className={`ss-root ${launching ? 'ss-launching' : ''}`} style={themeVars(themeById(prefs.board), prefs.pieces)}>
            <div className="ss-ambient" aria-hidden="true">
                <div className="ss-orb ss-orb-1" />
                <div className="ss-orb ss-orb-2" />
            </div>

            <div className="ss-container">
                {/* ── Left: live preview + appearance ── */}
                <aside className="ss-left">
                    <header className="ss-head ss-enter" style={enter(0)}>
                        <Link to="/" className="ss-home" aria-label="Back to home page">
                            <ArrowLeft size={16} aria-hidden="true" />
                        </Link>
                        <div>
                            <h1 className="ss-title">New game</h1>
                            <p className="ss-sub">vs. Yeamin Chess Bot</p>
                        </div>
                    </header>

                    <div className="ss-preview ss-enter" style={enter(1)}>
                        <div className="ss-preview-board">
                            <OpeningPreview moves={line.moves} orientation={side === 'black' ? 'black' : 'white'} />
                        </div>
                        <div className="ss-preview-caption" key={side}>
                            <Sparkles size={14} aria-hidden="true" />
                            <span>{line.title}</span>
                        </div>
                    </div>

                    <section className="ss-appearance ss-enter" style={enter(2)} aria-labelledby="ap-title">
                        <h2 className="ss-section-title" id="ap-title"><Palette size={15} aria-hidden="true" /> Appearance</h2>
                        <AppearancePicker />
                    </section>
                </aside>

                {/* ── Right: game options ── */}
                <div className="ss-right">
                    <section className="ss-section ss-enter" style={enter(1)} aria-labelledby="side-title">
                        <div className="ss-section-hd">
                            <h2 className="ss-section-title" id="side-title"><Swords size={15} aria-hidden="true" /> Play as</h2>
                        </div>
                        <div className="ss-sides" role="radiogroup" aria-labelledby="side-title">
                            {SIDES.map(s => {
                                const on = side === s.id;
                                return (
                                    <button
                                        key={s.id}
                                        role="radio"
                                        aria-checked={on}
                                        className={`ss-side ${on ? 'on' : ''}`}
                                        onClick={() => setSide(s.id)}
                                    >
                                        <span className={`ss-side-icon ss-side-${s.id}`}>
                                            {s.id === 'random' ? (
                                                <span className="ss-random">
                                                    <span className="ss-random-half ss-random-w"><PieceImg set={prefs.pieces} code="wK" size={44} /></span>
                                                    <span className="ss-random-half ss-random-b"><PieceImg set={prefs.pieces} code="bK" size={44} /></span>
                                                    <Shuffle size={14} className="ss-shuffle" aria-hidden="true" />
                                                </span>
                                            ) : (
                                                <PieceImg set={prefs.pieces} code={s.id === 'white' ? 'wK' : 'bK'} size={44} />
                                            )}
                                        </span>
                                        <span className="ss-side-label">{s.label}</span>
                                        <span className="ss-side-hint">{s.hint}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    <section className="ss-section ss-enter" style={enter(2)} aria-labelledby="pers-title">
                        <div className="ss-section-hd">
                            <h2 className="ss-section-title" id="pers-title"><Sparkles size={15} aria-hidden="true" /> Bot personality</h2>
                            <span className="ss-badge">{Math.round(previewStyle.value * 100)}% Yeamin</span>
                        </div>

                        <div className="ss-pers-track" role="radiogroup" aria-labelledby="pers-title">
                            <div className="ss-pers-line" aria-hidden="true">
                                <div className="ss-pers-fill" style={{ width: `${(styleIdx / (STYLE_PRESETS.length - 1)) * 100}%` }} />
                            </div>
                            {STYLE_PRESETS.map((p, i) => (
                                <button
                                    key={p.label}
                                    role="radio"
                                    aria-checked={styleIdx === i}
                                    className={`ss-pers-node ${styleIdx === i ? 'on' : ''}`}
                                    onClick={() => setStyleIdx(i)}
                                    onMouseEnter={() => setHoverStyle(i)}
                                    onMouseLeave={() => setHoverStyle(null)}
                                    onFocus={() => setHoverStyle(i)}
                                    onBlur={() => setHoverStyle(null)}
                                >
                                    <span className="ss-pers-icon"><p.Icon size={20} aria-hidden="true" /></span>
                                    <span className="ss-pers-label">{p.label}</span>
                                </button>
                            ))}
                        </div>

                        <div className="ss-pers-desc" aria-live="polite">
                            <PreviewIcon size={18} className="ss-pers-desc-icon" aria-hidden="true" key={previewStyle.label} />
                            <p key={`d-${previewStyle.label}`}><strong>{previewStyle.label}.</strong> {previewStyle.desc}</p>
                        </div>
                    </section>

                    <section className="ss-section ss-enter" style={enter(3)} aria-labelledby="depth-title">
                        <div className="ss-section-hd">
                            <h2 className="ss-section-title" id="depth-title"><Gauge size={15} aria-hidden="true" /> Strength & speed</h2>
                            <span
                                className="ss-time-badge"
                                style={{ background: `${activeZone.color}1f`, borderColor: `${activeZone.color}55`, color: activeZone.color }}
                            >
                                {thinkTime} per move
                            </span>
                        </div>

                        <div className="ss-depth-cards" role="radiogroup" aria-labelledby="depth-title">
                            {DEPTH_SPECTRUM.map(d => (
                                <button
                                    key={d.depth}
                                    role="radio"
                                    aria-checked={depth === d.depth}
                                    className={`ss-depth-card ${depth === d.depth ? 'on' : ''}`}
                                    style={{ '--dc': d.color } as CSSProperties}
                                    onClick={() => setDepth(d.depth)}
                                >
                                    <d.Icon size={18} className="ss-dc-icon" aria-hidden="true" />
                                    <span className="ss-dc-name">{d.label}</span>
                                    <span className="ss-dc-time">{d.time}</span>
                                </button>
                            ))}
                        </div>

                        <div className="ss-slider">
                            <div className="ss-slider-labels">
                                <span>Faster</span>
                                <span style={{ color: activeZone.color, fontWeight: 700 }}>Search depth {depth}</span>
                                <span>Stronger</span>
                            </div>
                            <div className="ss-slider-track-wrap">
                                <div className="ss-slider-track">
                                    <div className="ss-slider-fill" style={{ width: `${depthPct}%`, background: `linear-gradient(90deg, #2ecc71, ${activeZone.color})` }} />
                                    <div className="ss-slider-thumb" style={{ left: `${depthPct}%`, borderColor: activeZone.color }} />
                                </div>
                                <input
                                    type="range" min={3} max={18} step={1} value={depth}
                                    onChange={e => setDepth(+e.target.value)}
                                    className="ss-slider-input"
                                    aria-label="Search depth"
                                    aria-valuetext={`Depth ${depth}, about ${getThinkTime(depth, 0)} per move`}
                                />
                            </div>
                        </div>
                    </section>

                    <ul className="ss-perks ss-enter" style={enter(4)} aria-label="In-game features">
                        {PERKS.map(({ Icon, label }) => (
                            <li key={label}><Icon size={15} aria-hidden="true" /> {label}</li>
                        ))}
                    </ul>

                    <button className="ss-start ss-enter" style={enter(5)} onClick={start} disabled={launching}>
                        <span className="ss-start-icon"><Play size={20} fill="currentColor" aria-hidden="true" /></span>
                        <span className="ss-start-text">
                            <span className="ss-start-main">Start game</span>
                            <span className="ss-start-sub">
                                {side === 'random' ? 'Random side' : side === 'white' ? 'As White' : 'As Black'} · {preset.label} · depth {depth}
                            </span>
                        </span>
                        <span className="ss-start-kbd" aria-hidden="true">{thinkTime}/move</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
