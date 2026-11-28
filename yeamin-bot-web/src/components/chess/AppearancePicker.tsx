import { Check, Grid3x3, Target, Volume2, VolumeX } from 'lucide-react';
import { BOARD_THEMES, PIECE_SETS, setPrefs, usePrefs } from '../../app/appearance';
import { playSound } from '../../app/sound';
import { PieceImg } from './PieceImg';
import './AppearancePicker.css';

/** Board theme, piece set and board options. Changes apply live and persist. */
export function AppearancePicker({ compact = false }: { compact?: boolean }) {
    const prefs = usePrefs();

    return (
        <div className={`ap-root ${compact ? 'ap-compact' : ''}`}>
            <div className="ap-group">
                <span className="ap-label" id="ap-board">Board</span>
                <div className="ap-swatches" role="radiogroup" aria-labelledby="ap-board">
                    {BOARD_THEMES.map(t => {
                        const on = prefs.board === t.id;
                        return (
                            <button
                                key={t.id}
                                role="radio"
                                aria-checked={on}
                                aria-label={`${t.name} board`}
                                title={t.name}
                                className={`ap-swatch ${on ? 'on' : ''}`}
                                onClick={() => setPrefs({ board: t.id })}
                            >
                                <span style={{ background: t.light }} />
                                <span style={{ background: t.dark }} />
                                <span style={{ background: t.dark }} />
                                <span style={{ background: t.light }} />
                                {on && <Check size={14} className="ap-swatch-check" aria-hidden="true" />}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="ap-group">
                <span className="ap-label" id="ap-pieces">Pieces</span>
                <div className="ap-sets" role="radiogroup" aria-labelledby="ap-pieces">
                    {PIECE_SETS.map(s => {
                        const on = prefs.pieces === s.id;
                        return (
                            <button
                                key={s.id}
                                role="radio"
                                aria-checked={on}
                                title={s.credit}
                                className={`ap-set ${on ? 'on' : ''}`}
                                onClick={() => setPrefs({ pieces: s.id })}
                            >
                                <span className="ap-set-pieces">
                                    <PieceImg set={s.id} code="wN" size={26} />
                                    <PieceImg set={s.id} code="bQ" size={26} />
                                </span>
                                <span className="ap-set-name">{s.name}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="ap-toggles">
                <Toggle
                    on={prefs.sound}
                    label="Sound"
                    Icon={prefs.sound ? Volume2 : VolumeX}
                    onChange={v => { setPrefs({ sound: v }); if (v) playSound('move'); }}
                />
                <Toggle on={prefs.coordinates} label={compact ? 'Coordinates' : 'Coords'} title="Board coordinates" Icon={Grid3x3} onChange={v => setPrefs({ coordinates: v })} />
                <Toggle on={prefs.showDests} label={compact ? 'Move hints' : 'Hints'} title="Show legal moves" Icon={Target} onChange={v => setPrefs({ showDests: v })} />
            </div>
        </div>
    );
}

function Toggle({ on, label, title, Icon, onChange }: { on: boolean; label: string; title?: string; Icon: typeof Check; onChange: (v: boolean) => void }) {
    return (
        <button className={`ap-toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={title ?? label} title={title} onClick={() => onChange(!on)}>
            <Icon size={15} aria-hidden="true" />
            <span>{label}</span>
            <span className="ap-switch" aria-hidden="true"><span /></span>
        </button>
    );
}
