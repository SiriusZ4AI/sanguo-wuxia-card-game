/** WebAudio 合成音效，无外部音频文件。 */
let ctx: AudioContext | null = null;
let muted = localStorage.getItem('sanguo-muted') === '1';

export function isMuted(): boolean { return muted; }
export function toggleMuted(): boolean {
  muted = !muted;
  localStorage.setItem('sanguo-muted', muted ? '1' : '0');
  return muted;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  if (!ctx) ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + dur);
}

export function playSound(kind: 'pull' | 'ssr' | 'sr' | 'star' | 'levelup' | 'win' | 'lose' | 'buy' | 'click' | 'equip' | 'forge' | 'crit') {
  if (muted) return;
  try {
    if (kind === 'pull') { tone(523, 0, 0.15); tone(659, 0.1, 0.15); tone(784, 0.2, 0.25); }
    if (kind === 'ssr') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.35, 'triangle', 0.16)); }
    if (kind === 'win') { tone(392, 0, 0.2, 'triangle'); tone(523, 0.15, 0.2, 'triangle'); tone(659, 0.3, 0.4, 'triangle'); }
    if (kind === 'lose') { tone(330, 0, 0.3, 'sawtooth', 0.05); tone(262, 0.25, 0.45, 'sawtooth', 0.05); }
    if (kind === 'buy') { tone(988, 0, 0.12, 'square', 0.06); tone(1319, 0.09, 0.2, 'square', 0.06); }
    if (kind === 'click') tone(700, 0, 0.06, 'sine', 0.05);
    if (kind === 'sr') { [587, 740, 880].forEach((f, i) => tone(f, i * 0.08, 0.28, 'triangle', 0.11)); }
    if (kind === 'star') { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.1, 0.32, 'sine', 0.13)); }
    if (kind === 'levelup') { tone(659, 0, 0.14, 'triangle', 0.1); tone(880, 0.1, 0.22, 'triangle', 0.1); }
    if (kind === 'equip') { tone(392, 0, 0.12, 'triangle', 0.1); tone(587, 0.08, 0.16, 'triangle', 0.12); tone(880, 0.17, 0.26, 'sine', 0.12); }
    if (kind === 'forge') { tone(196, 0, 0.22, 'square', 0.05); tone(523, 0.05, 0.3, 'triangle', 0.13); tone(784, 0.16, 0.34, 'triangle', 0.14); tone(1175, 0.3, 0.45, 'sine', 0.14); }
    if (kind === 'crit') { [659, 880, 1175, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.34, 'triangle', 0.15)); tone(131, 0, 0.3, 'square', 0.05); }
  } catch { /* 音频不可用时静默 */ }
}
