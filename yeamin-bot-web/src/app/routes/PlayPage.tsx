import { useState } from 'react';
import { SetupScreen } from './play/SetupScreen';
import { Game } from './play/Game';
import type { GameSettings } from './play/shared';

export function PlayPage() {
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
