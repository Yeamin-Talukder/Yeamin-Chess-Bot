import { Bot, Brain, Calculator, Coffee, Cog, Flame, Hourglass, Landmark, Scale, Zap, type LucideIcon } from 'lucide-react';

export type Side = 'white' | 'black';
export type SideChoice = Side | 'random';

export interface GameSettings {
    side: SideChoice;
    /** Resolved colour (random already picked). */
    playerColor: Side;
    styleStrength: number;
    depth: number;
}

export const DEPTH_TIME: Record<number, string> = {
    3: 'Instant', 4: 'Instant', 5: '< 1s', 6: '~1s', 7: '~2s', 8: '~3s', 9: '~4s', 10: '~5s',
    11: '~8s', 12: '~12s', 13: '~18s', 14: '~25s', 15: '~35s',
    16: '~50s', 17: '~70s', 18: '~90s',
};

export const STYLE_PRESETS: { label: string; value: number; Icon: LucideIcon; desc: string }[] = [
    { label: 'Pure Engine', value: 0.0, Icon: Cog, desc: 'Always plays Stockfish’s top-ranked move. Strongest, least human.' },
    { label: 'Mostly Engine', value: 0.3, Icon: Calculator, desc: 'Leans on engine rank, with a light touch of Yeamin’s preferences.' },
    { label: 'Balanced', value: 0.5, Icon: Scale, desc: 'Weighs engine rank and Yeamin’s style equally.' },
    { label: 'Yeamin Style', value: 0.8, Icon: Bot, desc: 'Plays mostly like Yeamin does in his real games. Recommended.' },
    { label: 'Pure Yeamin', value: 1.0, Icon: Brain, desc: 'Ignores engine rank and picks whichever candidate Yeamin is most likely to play — mistakes included.' },
];

export const DEPTH_SPECTRUM: { label: string; depth: number; time: string; desc: string; Icon: LucideIcon; color: string }[] = [
    { label: 'Casual', depth: 3, time: 'Instant', desc: 'Easiest', Icon: Coffee, color: '#2ecc71' },
    { label: 'Bullet', depth: 5, time: '< 1s', desc: 'Fast', Icon: Zap, color: '#e74c3c' },
    { label: 'Blitz', depth: 10, time: '~5s', desc: 'Balanced', Icon: Flame, color: '#f1c40f' },
    { label: 'Rapid', depth: 14, time: '~25s', desc: 'Strong', Icon: Hourglass, color: '#3498db' },
    { label: 'Classical', depth: 18, time: '~90s', desc: 'Deep', Icon: Landmark, color: '#9b59b6' },
];

/** Lines the setup preview replays — Yeamin's real repertoire. */
export const PREVIEW_LINES: Record<SideChoice, { title: string; moves: string[] }> = {
    // You play White → Yeamin answers with his Modern/Pirc setup.
    white: { title: 'Yeamin as Black · Modern Defence', moves: ['e4', 'g6', 'd4', 'Bg7', 'Nc3', 'd6', 'Nf3', 'Nf6', 'Be2', 'O-O'] },
    // You play Black → Yeamin opens with the King's Gambit.
    black: { title: 'Yeamin as White · King’s Gambit', moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'd6', 'Bc4', 'h6', 'O-O'] },
    random: { title: 'Random side · Yeamin knows both', moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'Bc4', 'g4', 'O-O'] },
};

export function getThinkTime(depth: number, style: number): string {
    if (style >= 1.0) return '< 1s';
    return DEPTH_TIME[depth] ?? '~?s';
}

export function styleLabel(value: number) {
    return STYLE_PRESETS.find(p => p.value === value)?.label ?? `${Math.round(value * 100)}% style`;
}
