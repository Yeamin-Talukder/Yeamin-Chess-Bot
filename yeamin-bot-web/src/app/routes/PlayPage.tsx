import { useState } from 'react';
import { SetupScreen } from './play/SetupScreen';
import { Game } from './play/Game';
import type { GameSettings } from './play/shared';
import { usePageMeta } from '../usePageMeta';

export function PlayPage() {
    usePageMeta({
        title: 'Play Chess Online vs Yeamin Bot — Free, No Sign-Up',
        description: 'Start a free chess game against Yeamin Chess Bot. Pick your side, the bot’s personality and its strength, then play in your browser with takebacks and move-by-move explanations.',
        path: '/play',
    });
    const [settings, setSettings] = useState<GameSettings | null>(null);
    const [lastSettings, setLastSettings] = useState<GameSettings | undefined>(undefined);
    const [gameKey, setGameKey] = useState(0);

    if (!settings) {
        return <SetupScreen initial={lastSettings} onStart={s => { setSettings(s); setLastSettings(s); }} />;
    }

    // A rematch on "Random" re-rolls the colour, like a fresh game.
    const rematch = () => {
        if (settings.side === 'random') {
            setSettings({ ...settings, playerColor: Math.random() < 0.5 ? 'white' : 'black' });
        }
        setGameKey(k => k + 1);
    };

    return (
        <Game
            key={gameKey}
            settings={settings}
            onExit={() => { setSettings(null); setGameKey(k => k + 1); }}
            onRematch={rematch}
        />
    );
}
