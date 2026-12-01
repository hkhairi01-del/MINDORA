// Paper page-turn sound synthesized with the Web Audio API (no audio files).
export const sound = { muted: false };
let ctx: AudioContext | null = null;

export function paperFlip() {
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    ctx = ctx ?? new AC();
    if (ctx.state === "suspended") ctx.resume();
    const dur = 0.38, n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) ** 2 * (1 - t * 0.6); }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(1500, ctx.currentTime);
    bp.frequency.exponentialRampToValueAtTime(5500, ctx.currentTime + dur);
    const g = ctx.createGain(); g.gain.value = 0.22;
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start();
  } catch { /* audio unavailable: stay silent */ }
}
