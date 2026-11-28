import type { ReactNode } from 'react';
import { themeById, themeVars, usePrefs } from '../../app/appearance';

/** Applies the user's board theme, piece set and coordinate preference to any Chessground board inside. */
export function ThemedBoard({ children, className = '' }: { children: ReactNode; className?: string }) {
    const prefs = usePrefs();
    return (
        <div
            className={`themed-board ${prefs.coordinates ? '' : 'hide-coords'} ${className}`}
            style={themeVars(themeById(prefs.board), prefs.pieces)}
        >
            {children}
        </div>
    );
}
