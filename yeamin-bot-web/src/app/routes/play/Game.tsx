import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Chess, type Move, type Square } from 'chess.js';
import type { Api } from '@lichess-org/chessground/api';
import type { Key, Dests, Color as CgColor } from '@lichess-org/chessground/types';
import {
    ArrowDownUp, Bot, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Flag, Handshake, Palette,
    RotateCcw, SlidersHorizontal, Trophy, Undo2, User, Volume2, VolumeX, X,
} from 'lucide-react';
import { ChessgroundBoard } from '../../../components/chess/ChessgroundBoard';
import { ThemedBoard } from '../../../components/chess/ThemedBoard';
import { PieceImg } from '../../../components/chess/PieceImg';
import { AppearancePicker } from '../../../components/chess/AppearancePicker';
import { StockfishService } from '../../../engine/StockfishService';
import { YeaminModel } from '../../../ml/ModelLoader';
import { YeaminBot, type BotDecision } from '../../../bot/YeaminBot';
import { setPrefs, usePrefs } from '../../appearance';
import { playSound, soundForMove } from '../../sound';
import { getThinkTime, styleLabel, type GameSettings } from './shared';
import './Game.css';

// ─── Types & helpers ─────────────────────────────────────────────────────────

type Outcome = 'win' | 'loss' | 'draw';
interface GameResult { outcome: Outcome; title: string; detail: string }
interface Insight {
    san: string;
    candidates: { san: string; rank: number; stylePct: number; chosen: boolean; book: boolean }[];
}
type PromoRole = 'q' | 'r' | 'b' | 'n';

const START_FEN = new Chess().fen();
const MIN_THINK_MS = 350; // instant replies feel abrupt; give the eye a beat

function getLegalDests(chess: Chess): Dests {
    const dests: Dests = new Map();
    for (const m of chess.moves({ verbose: true })) {
        const src = m.from as Key;
        if (!dests.has(src)) dests.set(src, []);
        dests.get(src)!.push(m.to as Key);
    }
    return dests;
}

const turnColor = (c: Chess): CgColor => (c.turn() === 'w' ? 'white' : 'black');

const VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const START_COUNT: Record<string, number> = { q: 1, r: 2, b: 2, n: 2, p: 8 };

/** Captured pieces as piece codes (e.g. "bN"), most valuable first. */
function getMaterial(chess: Chess) {
    const count = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 } as Record<string, number>, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } as Record<string, number> };
    let diff = 0;
    for (const row of chess.board()) for (const sq of row) {
        if (!sq || sq.type === 'k') continue;
        count[sq.color][sq.type]++;
        diff += (sq.color === 'w' ? 1 : -1) * VALUES[sq.type];
    }
    const takenBy = { white: [] as string[], black: [] as string[] };
    for (const [t, n] of Object.entries(START_COUNT)) {
        for (let i = 0; i < Math.max(0, n - count.b[t]); i++) takenBy.white.push('b' + t.toUpperCase());
        for (let i = 0; i < Math.max(0, n - count.w[t]); i++) takenBy.black.push('w' + t.toUpperCase());
    }
    return { takenBy, diff };
}

function describeResult(chess: Chess, lastMoverIsPlayer: boolean): GameResult {
    if (chess.isCheckmate()) {
        return lastMoverIsPlayer
            ? { outcome: 'win', title: 'You won!', detail: 'Checkmate. You beat Yeamin’s style.' }
            : { outcome: 'loss', title: 'Yeamin wins', detail: 'Checkmate. Want a rematch?' };
    }
    if (chess.isStalemate()) return { outcome: 'draw', title: 'Draw', detail: 'Stalemate — no legal moves, but no check.' };
    if (chess.isThreefoldRepetition()) return { outcome: 'draw', title: 'Draw', detail: 'Threefold repetition.' };
    if (chess.isInsufficientMaterial()) return { outcome: 'draw', title: 'Draw', detail: 'Insufficient material to checkmate.' };
    return { outcome: 'draw', title: 'Draw', detail: '50-move rule.' };
}

function uciToSan(fen: string, uci: string): string {
    try {
        return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined }).san;
    } catch {
        return uci;
    }
}

function buildInsight(fen: string, d: BotDecision): Insight {
    return {
        san: uciToSan(fen, d.bestMoveUci),
        candidates: d.candidates.slice(0, 3).map(c => ({
            san: uciToSan(fen, c.move),
            rank: c.rank,
            stylePct: Math.round((c.styleProb ?? 0) * 100),
            chosen: c.move === d.bestMoveUci,
            book: c.finalScore >= 1000,
        })),
    };
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// ─── Small components ────────────────────────────────────────────────────────

function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
    useEffect(() => {
        if (!onClose) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    return (
        <div className="dlg-backdrop" onClick={onClose}>
            <div className="dlg" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
                {children}
            </div>
        </div>
    );
}

function PromotionPicker({ to, color, orientation, set, onPick, onCancel }: {
    to: Key; color: CgColor; orientation: CgColor; set: string;
    onPick: (r: PromoRole) => void; onCancel: () => void;
}) {
    const file = to.charCodeAt(0) - 97;
    const col = orientation === 'white' ? file : 7 - file;
    const fromTop = (to[1] === '8') === (orientation === 'white');
    const roles: PromoRole[] = ['q', 'n', 'r', 'b'];
    const names: Record<PromoRole, string> = { q: 'Queen', n: 'Knight', r: 'Rook', b: 'Bishop' };
    const c = color === 'white' ? 'w' : 'b';

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onCancel]);

    return (
        <div className="promo-overlay" onClick={onCancel}>
            <div
                className={`promo-col ${fromTop ? 'from-top' : 'from-bottom'}`}
                style={{ left: `${col * 12.5}%` }}
                role="dialog"
                aria-label="Choose a piece to promote to"
                onClick={e => e.stopPropagation()}
            >
                {roles.map((r, i) => (
                    <button
                        key={r}
                        className="promo-btn"
                        style={{ '--i': i } as CSSProperties}
                        onClick={() => onPick(r)}
                        aria-label={`Promote to ${names[r]}`}
                        autoFocus={i === 0}
                    >
                        <PieceImg set={set} code={c + r.toUpperCase()} size="100%" />
                    </button>
                ))}
                <button className="promo-cancel" onClick={onCancel} aria-label="Cancel promotion"><X size={16} /></button>
            </div>
        </div>
    );
}

const CONFETTI_COLORS = ['#2ecc71', '#f1c40f', '#3498db', '#e74c3c', '#9b59b6', '#ecf0f1'];
function Confetti() {
    // Fixed pseudo-random layout so renders are stable.
    const bits = Array.from({ length: 36 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 9) * 0.07,
        dur: 1.6 + ((i * 13) % 10) / 10,
        rot: (i * 47) % 360,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    }));
    return (
        <div className="confetti" aria-hidden="true">
            {bits.map((b, i) => (
                <span
                    key={i}
                    style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, background: b.color, '--r': `${b.rot}deg` } as CSSProperties}
                />
            ))}
        </div>
    );
}

// ─── Game ────────────────────────────────────────────────────────────────────

export function Game({ settings, onExit, onRematch }: { settings: GameSettings; onExit: () => void; onRematch: () => void }) {
    const prefs = usePrefs();
    const { playerColor, styleStrength, depth } = settings;
    const botColor: CgColor = playerColor === 'white' ? 'black' : 'white';
    const pc = playerColor[0] as 'w' | 'b';

    // Dev-only: /play?fen=... starts from a custom position (handy for testing promotions, endgames).
    const chessRef = useRef<Chess>(null as unknown as Chess);
    if (!chessRef.current) {
        const devFen = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('fen') : null;
        let c = new Chess();
        if (devFen) { try { c = new Chess(devFen); } catch { /* ignore bad FEN */ } }
        chessRef.current = c;
    }
    const cgRef = useRef<Api | null>(null);
    const botRef = useRef<YeaminBot | null>(null);
    const botBusy = useRef(false);
    const endedRef = useRef(false);
    const viewRef = useRef<number | null>(null);
    const thinkStart = useRef(0);
    const moveListRef = useRef<HTMLOListElement>(null);

    const [status, setStatus] = useState('Loading engine…');
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [plies, setPlies] = useState<Move[]>([]);
    const [viewPly, setViewPlyState] = useState<number | null>(null);
    const [thinkTimer, setThinkTimer] = useState<number | null>(null);
    const [material, setMaterial] = useState(() => getMaterial(chessRef.current));
    const [isFlipped, setIsFlipped] = useState(false);
    const [result, setResult] = useState<GameResult | null>(null);
    const [showResult, setShowResult] = useState(false);
    const [confirm, setConfirm] = useState<null | 'resign' | 'leave'>(null);
    const [insight, setInsight] = useState<Insight | null>(null);
    const [promo, setPromo] = useState<{ from: Key; to: Key } | null>(null);
    const [showAppearance, setShowAppearance] = useState(false);

    const orientation: CgColor = isFlipped ? botColor : playerColor;
    const thinking = thinkTimer !== null;

    const setViewPly = (v: number | null) => { viewRef.current = v; setViewPlyState(v); };
    const refreshPlies = () => setPlies(chessRef.current.history({ verbose: true }));

    // ── Board sync ──────────────────────────────────────────────────────────
    function syncBoard() {
        const chess = chessRef.current;
        const cg = cgRef.current;
        if (!cg) return;
        const locked = chess.isGameOver() || endedRef.current || !botRef.current;
        const hist = chess.history({ verbose: true });
        const last = hist[hist.length - 1];
        cg.set({
            fen: chess.fen(),
            turnColor: turnColor(chess),
            lastMove: last ? [last.from as Key, last.to as Key] : undefined,
            check: chess.inCheck() ? turnColor(chess) : false,
            movable: {
                color: locked ? undefined : playerColor,
                dests: locked ? new Map() : getLegalDests(chess),
                free: false,
            },
        });
        if (locked) cg.cancelPremove();
        setMaterial(getMaterial(chess));
    }

    function showPly(ply: number) {
        const cg = cgRef.current;
        if (!cg) return;
        const hist = chessRef.current.history({ verbose: true });
        const fen = ply === 0 ? (hist[0]?.before ?? chessRef.current.fen() ?? START_FEN) : hist[ply - 1].after;
        const c = new Chess(fen);
        cg.cancelPremove();
        cg.set({
            fen,
            turnColor: turnColor(c),
            lastMove: ply > 0 ? [hist[ply - 1].from as Key, hist[ply - 1].to as Key] : undefined,
            check: c.inCheck() ? turnColor(c) : false,
            movable: { color: undefined, dests: new Map() },
        });
    }

    function goTo(ply: number) {
        const total = chessRef.current.history().length;
        const clamped = Math.max(0, Math.min(total, ply));
        if (clamped === total) {
            if (viewRef.current === null) return;
            setViewPly(null);
            syncBoard();
        } else {
            setViewPly(clamped);
            showPly(clamped);
        }
        playSound('move');
    }

    const setTurnStatus = () => setStatus(chessRef.current.inCheck() ? 'Your turn — you’re in check' : 'Your turn');

    function finish(r: GameResult) {
        endedRef.current = true;
        setResult(r);
        setShowResult(true);
        setStatus(r.title);
        setThinkTimer(null);
        setTimeout(() => playSound(r.outcome === 'win' ? 'win' : r.outcome === 'loss' ? 'lose' : 'draw'), 250);
    }

    /** Shared bookkeeping after any move lands on the board. */
    function afterMove(mv: Move, byPlayer: boolean) {
        const chess = chessRef.current;
        refreshPlies();
        playSound(soundForMove(mv));
        if (chess.isGameOver()) {
            finish(describeResult(chess, byPlayer));
            syncBoard();
            return;
        }
        syncBoard();
        if (byPlayer) {
            setTimeout(() => doBotMoveRef.current(), 200);
        } else {
            setTurnStatus();
            cgRef.current?.playPremove();
        }
    }

    // ── Bot move ────────────────────────────────────────────────────────────
    async function doBotMove() {
        const chess = chessRef.current;
        if (!botRef.current || botBusy.current || chess.isGameOver() || endedRef.current) return;

        botBusy.current = true;
        thinkStart.current = Date.now();
        setThinkTimer(0);
        setStatus('Yeamin is thinking…');

        try {
            const fenBefore = chess.fen();
            const [decision] = await Promise.all([
                botRef.current.predictMove(fenBefore, { styleStrength, maxCplDrop: 500, depth, multiPV: 15, skillLevel: 5 }),
                sleep(MIN_THINK_MS),
            ]);
            // Resigned, left, or took back while the bot was thinking.
            if (endedRef.current || chess.fen() !== fenBefore) return;

            const u = decision.bestMoveUci;
            const mv = chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
            setInsight(buildInsight(fenBefore, decision));
            botBusy.current = false; // must be clear before a queued premove fires
            setThinkTimer(null);
            if (viewRef.current !== null) setViewPly(null);
            afterMove(mv, false);
        } catch (e) {
            console.error('Bot error:', e);
            setStatus('Bot error — your turn');
            setThinkTimer(null);
        } finally {
            botBusy.current = false;
        }
    }

    // ── Player move ─────────────────────────────────────────────────────────
    function commitPlayerMove(from: Key, to: Key, promotion?: PromoRole) {
        const chess = chessRef.current;
        let mv: Move;
        try { mv = chess.move({ from, to, promotion }); }
        catch { syncBoard(); return; }
        afterMove(mv, true);
    }

    function onUserMove(from: Key, to: Key) {
        if (botBusy.current || endedRef.current || viewRef.current !== null) { syncBoard(); return; }
        const piece = chessRef.current.get(from as Square);
        if (piece?.type === 'p' && (to[1] === '8' || to[1] === '1')) {
            setPromo({ from, to });
            return;
        }
        commitPlayerMove(from, to);
    }

    // Chessground keeps the handlers from its first render; route through refs to the latest ones.
    const onUserMoveRef = useRef(onUserMove);
    const doBotMoveRef = useRef(doBotMove);
    useLayoutEffect(() => {
        onUserMoveRef.current = onUserMove;
        doBotMoveRef.current = doBotMove;
    });

    // ── Engine + model lifecycle ────────────────────────────────────────────
    useEffect(() => {
        let cancelled = false;
        endedRef.current = false; // StrictMode re-mount in dev resets the cleanup's lock
        const engine = new StockfishService();

        (async () => {
            try {
                await engine.waitForReady();
                if (cancelled) return;
                setStatus('Loading Yeamin’s style model…');
                const model = new YeaminModel();
                await model.initialize();
                if (cancelled) return;
                botRef.current = new YeaminBot(engine, model);
                setLoading(false);
                syncBoard();
                if (playerColor === 'black') {
                    setTimeout(() => doBotMoveRef.current(), 500);
                } else {
                    setStatus('Your turn');
                }
            } catch (e) {
                if (cancelled) return;
                console.error(e);
                setLoading(false);
                setLoadError(true);
                setStatus('Couldn’t load the bot');
            }
        })();

        return () => {
            cancelled = true;
            endedRef.current = true;
            engine.quit();
            botRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Live think timer
    useEffect(() => {
        if (!thinking) return;
        const id = setInterval(() => setThinkTimer(Math.floor((Date.now() - thinkStart.current) / 1000)), 500);
        return () => clearInterval(id);
    }, [thinking]);

    // Keep the active move visible in the list
    useEffect(() => {
        const el = moveListRef.current?.querySelector('.move-active, .move-last');
        el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, [plies.length, viewPly]);

    // Move-hint preference applies live
    useEffect(() => {
        cgRef.current?.set({ movable: { showDests: prefs.showDests }, premovable: { showDests: prefs.showDests } });
    }, [prefs.showDests]);

    // ── Actions ─────────────────────────────────────────────────────────────
    const flip = () => { setIsFlipped(f => !f); cgRef.current?.toggleOrientation(); };

    const resign = () => {
        setConfirm(null);
        finish({ outcome: 'loss', title: 'You resigned', detail: 'Yeamin takes the point this time.' });
        syncBoard();
    };

    const canTakeback = !loading && !thinking && !result && !promo
        && chessRef.current.turn() === pc && plies.some(m => m.color === pc);

    const takeback = () => {
        if (!canTakeback) return;
        const chess = chessRef.current;
        chess.undo(); // bot's reply (if any)
        if (chess.turn() !== pc) chess.undo(); // the player's move
        if (chess.turn() !== pc) chess.undo();
        refreshPlies();
        setInsight(null);
        setViewPly(null);
        syncBoard();
        setTurnStatus();
        playSound('move');
    };

    const gameInProgress = plies.length > 0 && !result;
    const requestLeave = () => (gameInProgress ? setConfirm('leave') : onExit());

    // Keyboard: ←/→ review, Home/End, F flip, Ctrl+Z takeback
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (confirm || showResult || promo || showAppearance) return;
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
            const cur = viewRef.current ?? chessRef.current.history().length;
            if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(cur - 1); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(cur + 1); }
            else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
            else if (e.key === 'End') { e.preventDefault(); goTo(Infinity); }
            else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey) flip();
            else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); takeback(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    // ── Render ──────────────────────────────────────────────────────────────
    const cgConfig = {
        orientation,
        coordinates: true,
        movable: {
            color: undefined, // enabled by syncBoard() once the bot is ready
            free: false,
            dests: new Map(),
            showDests: prefs.showDests,
            events: { after: (o: Key, d: Key) => onUserMoveRef.current(o, d) },
        },
        highlight: { lastMove: true, check: true },
        animation: { enabled: true, duration: 220 },
        draggable: { enabled: true, showGhost: true },
        selectable: { enabled: true },
        premovable: { enabled: true, showDests: prefs.showDests, castle: true },
        drawable: { enabled: true },
    };

    const topIsBot = orientation === playerColor;
    const adv = (c: CgColor) => (c === 'white' ? Math.max(0, material.diff) : Math.max(0, -material.diff));

    const strip = (who: 'bot' | 'you') => {
        const color = who === 'bot' ? botColor : playerColor;
        const taken = material.takenBy[color];
        return (
            <div className={`player-strip ${who === 'bot' && thinking ? 'is-thinking' : ''}`}>
                <span className={`player-avatar avatar-${who}`} aria-hidden="true">
                    {who === 'bot' ? <Bot size={18} /> : <User size={18} />}
                </span>
                <div className="player-details">
                    <span className="player-name-text">{who === 'bot' ? 'Yeamin Bot' : 'You'}</span>
                    <span className="player-sub-text">
                        {who === 'bot' ? `${styleLabel(styleStrength)} · depth ${depth}` : playerColor === 'white' ? 'White' : 'Black'}
                    </span>
                </div>
                <div className="captured-row" aria-label={taken.length ? `${taken.length} captured` : undefined}>
                    {taken.map((code, i) => (
                        <PieceImg key={`${code}-${i}`} set={prefs.pieces} code={code} size={18} className="captured-piece" />
                    ))}
                    {adv(color) > 0 && <span className="material-adv">+{adv(color)}</span>}
                </div>
                {who === 'bot' && thinking && (
                    <div className="think-indicator" aria-hidden="true">
                        <span className="think-dots"><span /><span /><span /></span>
                        <span className="think-secs">{thinkTimer}s</span>
                    </div>
                )}
            </div>
        );
    };

    const reviewing = viewPly !== null;
    const curPly = viewPly ?? plies.length;
    const statusKind = loadError ? 'gs-error' : reviewing ? 'gs-review' : result ? 'gs-over' : thinking || loading ? 'gs-thinking' : 'gs-player';

    return (
        <div className="game-root">
            <header className="game-topbar">
                <div className="topbar-left">
                    <button className="tb-btn" onClick={requestLeave}>
                        <SlidersHorizontal size={15} aria-hidden="true" /> <span>Settings</span>
                    </button>
                </div>
                <Link to="/" className="topbar-logo" onClick={e => { if (gameInProgress) { e.preventDefault(); setConfirm('leave'); } }}>
                    <img src="/favicon.svg" alt="" width={20} height={20} />
                    <span>Yeamin Chess Bot</span>
                </Link>
                <div className="topbar-actions">
                    <button
                        className="tb-btn tb-icon"
                        aria-label={prefs.sound ? 'Mute sounds' : 'Unmute sounds'}
                        title={prefs.sound ? 'Mute' : 'Unmute'}
                        onClick={() => setPrefs({ sound: !prefs.sound })}
                    >
                        {prefs.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    </button>
                    <div className="tb-pop-wrap">
                        <button
                            className={`tb-btn tb-icon ${showAppearance ? 'on' : ''}`}
                            aria-label="Board appearance"
                            aria-expanded={showAppearance}
                            title="Board & pieces"
                            onClick={() => setShowAppearance(s => !s)}
                        >
                            <Palette size={16} />
                        </button>
                        {showAppearance && (
                            <>
                                <div className="pop-scrim" onClick={() => setShowAppearance(false)} />
                                <div className="appearance-pop" role="dialog" aria-label="Board appearance">
                                    <div className="pop-head">
                                        <span>Board & pieces</span>
                                        <button className="pop-close" onClick={() => setShowAppearance(false)} aria-label="Close"><X size={16} /></button>
                                    </div>
                                    <AppearancePicker compact />
                                </div>
                            </>
                        )}
                    </div>
                    <button className="tb-btn tb-icon" title="Flip board (F)" aria-label="Flip board" onClick={flip}>
                        <ArrowDownUp size={16} />
                    </button>
                </div>
            </header>

            <main className="game-main">
                <div className="game-board-col">
                    {strip(topIsBot ? 'bot' : 'you')}
                    <div className={`board-shell ${reviewing ? 'is-reviewing' : ''} ${result?.outcome === 'win' ? 'is-won' : ''}`}>
                        <ThemedBoard className="board-fill">
                            <ChessgroundBoard config={cgConfig} onMount={api => { cgRef.current = api; syncBoard(); }} />
                        </ThemedBoard>
                        {promo && (
                            <PromotionPicker
                                to={promo.to}
                                color={playerColor}
                                orientation={orientation}
                                set={prefs.pieces}
                                onPick={r => { const p = promo; setPromo(null); commitPlayerMove(p.from, p.to, r); }}
                                onCancel={() => { setPromo(null); syncBoard(); }}
                            />
                        )}
                        {loading && (
                            <div className="board-loading" role="status">
                                <span className="spinner" aria-hidden="true" />
                                <span>{status}</span>
                            </div>
                        )}
                        {result?.outcome === 'win' && <Confetti />}
                    </div>
                    {strip(topIsBot ? 'you' : 'bot')}
                </div>

                <aside className="game-sidebar">
                    <div className={`game-status-card ${statusKind}`} role="status" aria-live="polite">
                        <span className="gs-dot" aria-hidden="true" />
                        <span className="gs-text">{reviewing ? `Reviewing move ${Math.ceil(curPly / 2) || 'start'}` : status}</span>
                        {reviewing && (
                            <button className="gs-live" onClick={() => goTo(Infinity)}>Back to game</button>
                        )}
                    </div>

                    {loadError && (
                        <div className="sb-error">
                            Stockfish or the model file failed to load. Check the browser console, then try reloading.
                            <button className="sa-btn sa-neutral" onClick={() => window.location.reload()}>Reload</button>
                        </div>
                    )}

                    <div className="history-panel">
                        <div className="history-header">
                            <h3 className="panel-heading">Moves</h3>
                            <span className="history-count">{plies.length ? `${Math.ceil(plies.length / 2)} played` : ''}</span>
                        </div>
                        <div className="history-body">
                            {plies.length === 0 ? (
                                <p className="history-placeholder">
                                    {playerColor === 'white' ? 'Drag a piece, or click it and then a square.' : 'Yeamin moves first as White.'}
                                </p>
                            ) : (
                                <ol className="move-list" ref={moveListRef}>
                                    {Array.from({ length: Math.ceil(plies.length / 2) }, (_, i) => {
                                        const cells = [i * 2, i * 2 + 1];
                                        return (
                                            <li key={i} className="move-row">
                                                <span className="move-num">{i + 1}.</span>
                                                {cells.map(idx => {
                                                    const m = plies[idx];
                                                    if (!m) return <span key={idx} />;
                                                    const ply = idx + 1;
                                                    const mine = m.color === pc;
                                                    const cls = [
                                                        'move-cell',
                                                        mine ? 'move-you' : 'move-bot',
                                                        reviewing && curPly === ply ? 'move-active' : '',
                                                        !reviewing && ply === plies.length ? 'move-last' : '',
                                                    ].join(' ');
                                                    return (
                                                        <button key={idx} className={cls} onClick={() => goTo(ply)} aria-label={`Go to ${m.san}`}>
                                                            {m.san}
                                                        </button>
                                                    );
                                                })}
                                            </li>
                                        );
                                    })}
                                </ol>
                            )}
                        </div>
                        <div className="nav-row" role="group" aria-label="Review moves">
                            <button className="nav-btn" onClick={() => goTo(0)} disabled={curPly === 0} aria-label="First position" title="First (Home)"><ChevronsLeft size={16} /></button>
                            <button className="nav-btn" onClick={() => goTo(curPly - 1)} disabled={curPly === 0} aria-label="Previous move" title="Previous (←)"><ChevronLeft size={16} /></button>
                            <button className="nav-btn" onClick={() => goTo(curPly + 1)} disabled={!reviewing} aria-label="Next move" title="Next (→)"><ChevronRight size={16} /></button>
                            <button className="nav-btn" onClick={() => goTo(Infinity)} disabled={!reviewing} aria-label="Current position" title="Current (End)"><ChevronsRight size={16} /></button>
                        </div>
                    </div>

                    <div className="insight-panel">
                        <h3 className="panel-heading">Why Yeamin played {insight ? <span className="insight-move">{insight.san}</span> : 'that'}</h3>
                        {insight ? (
                            <ul className="insight-list" key={insight.san + plies.length}>
                                {insight.candidates.map((c, i) => (
                                    <li key={c.san} className={`insight-row ${c.chosen ? 'insight-chosen' : ''}`} style={{ '--i': i } as CSSProperties}>
                                        <span className="insight-san">{c.san}</span>
                                        <span className="insight-meta">{c.book ? 'opening repertoire' : `engine #${c.rank}`}</span>
                                        <span className="insight-bar" title={`Style probability ${c.stylePct}%`}><span style={{ width: `${c.stylePct}%` }} /></span>
                                        <span className="insight-pct">{c.stylePct}%</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="insight-empty">After each bot move you’ll see its top candidates and how likely Yeamin was to play each one.</p>
                        )}
                    </div>

                    <div className="sidebar-action-row">
                        <button className="sa-btn sa-neutral" onClick={takeback} disabled={!canTakeback} title="Take back (Ctrl+Z)">
                            <Undo2 size={15} aria-hidden="true" /> Takeback
                        </button>
                        {result ? (
                            <button className="sa-btn sa-primary" onClick={onRematch}>
                                <RotateCcw size={15} aria-hidden="true" /> Rematch
                            </button>
                        ) : (
                            <button className="sa-btn sa-resign" onClick={() => setConfirm('resign')} disabled={loading || loadError}>
                                <Flag size={15} aria-hidden="true" /> Resign
                            </button>
                        )}
                    </div>
                    <p className="kbd-hint">
                        <kbd>←</kbd><kbd>→</kbd> review · <kbd>F</kbd> flip · <kbd>Ctrl</kbd>+<kbd>Z</kbd> takeback
                    </p>
                </aside>
            </main>

            {confirm && (
                <Dialog title={confirm === 'resign' ? 'Resign this game?' : 'Leave this game?'} onClose={() => setConfirm(null)}>
                    <h2 className="dlg-title">{confirm === 'resign' ? 'Resign this game?' : 'Leave this game?'}</h2>
                    <p className="dlg-text">{confirm === 'resign' ? 'Yeamin will be awarded the win.' : 'Your current game will be lost.'}</p>
                    <div className="dlg-actions">
                        <button className="sa-btn sa-neutral" autoFocus onClick={() => setConfirm(null)}>Keep playing</button>
                        <button className="sa-btn sa-danger" onClick={confirm === 'resign' ? resign : onExit}>
                            {confirm === 'resign' ? 'Resign' : 'Leave game'}
                        </button>
                    </div>
                </Dialog>
            )}

            {result && showResult && (
                <Dialog title={result.title} onClose={() => setShowResult(false)}>
                    <div className={`dlg-result-icon res-${result.outcome}`} aria-hidden="true">
                        {result.outcome === 'win' ? <Trophy size={30} /> : result.outcome === 'draw' ? <Handshake size={30} /> : <Bot size={30} />}
                    </div>
                    <h2 className="dlg-title">{result.title}</h2>
                    <p className="dlg-text">{result.detail}</p>
                    <p className="dlg-meta">{Math.ceil(plies.length / 2)} moves · {styleLabel(styleStrength)} · depth {depth} · {getThinkTime(depth, styleStrength)}/move</p>
                    <div className="dlg-actions dlg-actions-col">
                        <button className="sa-btn sa-primary" autoFocus onClick={onRematch}>
                            <RotateCcw size={15} aria-hidden="true" /> Rematch
                        </button>
                        <button className="sa-btn sa-neutral" onClick={onExit}>
                            <SlidersHorizontal size={15} aria-hidden="true" /> Change settings
                        </button>
                        <button className="dlg-link" onClick={() => setShowResult(false)}>Review the game</button>
                    </div>
                </Dialog>
            )}
        </div>
    );
}
