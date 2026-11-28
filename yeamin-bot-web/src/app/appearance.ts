import { useSyncExternalStore, type CSSProperties } from 'react';

// ─── Board themes ─────────────────────────────────────────────────────────────
// Colours follow the classic Lichess palettes where one exists.

export interface BoardTheme {
    id: string;
    name: string;
    light: string;
    dark: string;
    /** Last-move highlight, tuned per theme so it stays visible. */
    highlight: string;
}

export const BOARD_THEMES: BoardTheme[] = [
    { id: 'green', name: 'Green', light: '#c8d6b4', dark: '#6a9a5b', highlight: 'rgba(241,196,15,0.40)' },
    { id: 'brown', name: 'Brown', light: '#f0d9b5', dark: '#b58863', highlight: 'rgba(155,199,0,0.41)' },
    { id: 'blue', name: 'Blue', light: '#dee3e6', dark: '#8ca2ad', highlight: 'rgba(155,199,0,0.45)' },
    { id: 'purple', name: 'Purple', light: '#e4dbee', dark: '#9b7fb8', highlight: 'rgba(241,196,15,0.40)' },
    { id: 'slate', name: 'Slate', light: '#c9ced6', dark: '#6b7787', highlight: 'rgba(46,204,113,0.40)' },
    { id: 'coral', name: 'Coral', light: '#f3e1d4', dark: '#d1826b', highlight: 'rgba(52,152,219,0.35)' },
];

/** An 8×8 checkerboard as an SVG data URI (a8 is a light square). */
export function boardImage(t: BoardTheme): string {
    const enc = (c: string) => c.replace('#', '%23');
    const svg =
        `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'>` +
        `<defs><pattern id='p' width='2' height='2' patternUnits='userSpaceOnUse'>` +
        `<rect width='2' height='2' fill='${enc(t.light)}'/>` +
        `<rect x='1' width='1' height='1' fill='${enc(t.dark)}'/><rect y='1' width='1' height='1' fill='${enc(t.dark)}'/>` +
        `</pattern></defs><rect width='8' height='8' fill='url(%23p)'/></svg>`;
    return `url("data:image/svg+xml,${svg}")`;
}

const PIECE_CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'] as const;

export function pieceUrl(set: string, code: string) {
    return `/pieces/${set}/${code}.svg`;
}

/** CSS custom properties that themed boards read (see board-theme.css). */
export function themeVars(t: BoardTheme, pieceSet: string): CSSProperties {
    const vars: Record<string, string> = {
        '--sq-light': t.light,
        '--sq-dark': t.dark,
        '--board-image': boardImage(t),
        '--last-move': t.highlight,
    };
    for (const code of PIECE_CODES) vars[`--${code}`] = `url("${pieceUrl(pieceSet, code)}")`;
    return vars as CSSProperties;
}

// ─── Piece sets ───────────────────────────────────────────────────────────────

export interface PieceSet {
    id: string;
    name: string;
    credit: string;
}

export const PIECE_SETS: PieceSet[] = [
    { id: 'cburnett', name: 'Classic', credit: 'cburnett · Colin M.L. Burnett · GPLv2+' },
    { id: 'merida', name: 'Merida', credit: 'merida · Armando H. Marroquin · GPLv2+' },
];

// ─── Preferences store (persisted to localStorage) ───────────────────────────

export interface Prefs {
    board: string;
    pieces: string;
    sound: boolean;
    coordinates: boolean;
    showDests: boolean;
}

const KEY = 'yeamin-bot:prefs:v1';
const DEFAULTS: Prefs = { board: 'green', pieces: 'cburnett', sound: true, coordinates: true, showDests: true };

function load(): Prefs {
    try {
        const raw = localStorage.getItem(KEY);
        if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
    } catch { /* storage blocked or corrupt — fall back to defaults */ }
    return DEFAULTS;
}

let current: Prefs = load();
const listeners = new Set<() => void>();

export function setPrefs(patch: Partial<Prefs>) {
    current = { ...current, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* ignore */ }
    listeners.forEach(l => l());
}

export function getPrefs(): Prefs {
    return current;
}

export function usePrefs(): Prefs {
    return useSyncExternalStore(
        cb => { listeners.add(cb); return () => listeners.delete(cb); },
        () => current,
    );
}

export function themeById(id: string): BoardTheme {
    return BOARD_THEMES.find(t => t.id === id) ?? BOARD_THEMES[0];
}

export function pieceSetById(id: string): PieceSet {
    return PIECE_SETS.find(p => p.id === id) ?? PIECE_SETS[0];
}
