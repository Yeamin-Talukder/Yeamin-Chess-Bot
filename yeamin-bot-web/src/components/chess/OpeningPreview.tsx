import { useEffect, useRef } from 'react';
import { Chess } from 'chess.js';
import type { Api } from '@lichess-org/chessground/api';
import type { Key } from '@lichess-org/chessground/types';
import { ChessgroundBoard } from './ChessgroundBoard';
import { ThemedBoard } from './ThemedBoard';

/**
 * A view-only board that keeps replaying a short opening line.
 * Restarts whenever `moves` or `orientation` change.
 */
export function OpeningPreview({ moves, orientation, stepMs = 950 }: { moves: string[]; orientation: 'white' | 'black'; stepMs?: number }) {
    const apiRef = useRef<Api | null>(null);
    const lineKey = moves.join(' ');

    useEffect(() => {
        const api = apiRef.current;
        if (!api) return;
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let timer: ReturnType<typeof setTimeout>;
        let chess = new Chess();
        let i = 0;

        api.set({ orientation, fen: chess.fen(), lastMove: undefined });

        if (reduced) {
            // Show the final position without animating.
            for (const m of moves) chess.move(m);
            api.set({ fen: chess.fen() });
            return;
        }

        const step = () => {
            if (i >= moves.length) {
                timer = setTimeout(() => {
                    chess = new Chess();
                    i = 0;
                    api.set({ fen: chess.fen(), lastMove: undefined });
                    timer = setTimeout(step, stepMs);
                }, 2200);
                return;
            }
            const mv = chess.move(moves[i++]);
            // set() with a new FEN animates the diff (incl. castling and captures).
            api.set({
                fen: chess.fen(),
                lastMove: [mv.from as Key, mv.to as Key],
                check: chess.inCheck() ? (chess.turn() === 'w' ? 'white' : 'black') : undefined,
            });
            timer = setTimeout(step, stepMs);
        };
        timer = setTimeout(step, 600);
        return () => clearTimeout(timer);
        // lineKey captures `moves`
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lineKey, orientation, stepMs]);

    return (
        <ThemedBoard className="opening-preview">
            <ChessgroundBoard
                config={{
                    viewOnly: true,
                    orientation,
                    coordinates: true,
                    animation: { enabled: true, duration: 380 },
                    highlight: { lastMove: true, check: true },
                    drawable: { enabled: false },
                }}
                onMount={api => { apiRef.current = api; }}
            />
        </ThemedBoard>
    );
}
