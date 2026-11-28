// Move sounds synthesised with the Web Audio API — no audio files to download or license.
import { getPrefs } from './appearance';

export type SoundKind = 'move' | 'capture' | 'castle' | 'check' | 'start' | 'win' | 'lose' | 'draw';

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
}

/** A short filtered noise burst plus a low thump — sounds like a piece set down on wood. */
function knock(ac: AudioContext, at: number, gain: number, freq: number) {
    const len = Math.floor(ac.sampleRate * 0.06);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);

    const noise = ac.createBufferSource();
    noise.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = 1.2;
    const ng = ac.createGain();
    ng.gain.value = gain;
    noise.connect(bp).connect(ng).connect(ac.destination);
    noise.start(at);

    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq / 8, at);
    osc.frequency.exponentialRampToValueAtTime(60, at + 0.08);
    const og = ac.createGain();
    og.gain.setValueAtTime(gain * 0.6, at);
    og.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
    osc.connect(og).connect(ac.destination);
    osc.start(at);
    osc.stop(at + 0.12);
}

function tone(ac: AudioContext, at: number, freq: number, dur: number, gain = 0.08) {
    const osc = ac.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(at);
    osc.stop(at + dur + 0.05);
}

export function playSound(kind: SoundKind) {
    if (!getPrefs().sound) return;
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + 0.01;
    switch (kind) {
        case 'move': knock(ac, t, 0.5, 1800); break;
        case 'capture': knock(ac, t, 0.8, 1200); knock(ac, t + 0.045, 0.45, 2200); break;
        case 'castle': knock(ac, t, 0.5, 1800); knock(ac, t + 0.09, 0.45, 1600); break;
        case 'check': knock(ac, t, 0.6, 1500); tone(ac, t + 0.02, 880, 0.18, 0.05); break;
        case 'start': tone(ac, t, 523, 0.15); tone(ac, t + 0.1, 784, 0.25); break;
        case 'win': tone(ac, t, 523, 0.2); tone(ac, t + 0.12, 659, 0.2); tone(ac, t + 0.24, 784, 0.4); break;
        case 'lose': tone(ac, t, 392, 0.25); tone(ac, t + 0.15, 311, 0.45); break;
        case 'draw': tone(ac, t, 523, 0.25); tone(ac, t + 0.15, 523, 0.3); break;
    }
}

/** Pick the right sound from a chess.js move. */
export function soundForMove(m: { san: string; flags: string }): SoundKind {
    if (m.san.includes('+') || m.san.includes('#')) return 'check';
    if (m.flags.includes('k') || m.flags.includes('q')) return 'castle';
    if (m.flags.includes('c') || m.flags.includes('e')) return 'capture';
    return 'move';
}
