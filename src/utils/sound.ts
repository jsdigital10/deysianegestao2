export type SoundEffectType = 'ride' | 'expense' | 'goal' | 'success' | 'error';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Browser blocked autoplay before user gesture; ignore gracefully
    });
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.08
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSoundEffect(effect: SoundEffectType, enabled: boolean) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (effect) {
      case 'ride':
        // Bright ascending confirmation chime
        playTone(ctx, 587.33, 0, 0.12, 'triangle', 0.08);
        playTone(ctx, 880, 0.08, 0.18, 'sine', 0.09);
        break;
      case 'expense':
        // Crisp soft two-note tap
        playTone(ctx, 440, 0, 0.1, 'sine', 0.06);
        playTone(ctx, 349.23, 0.07, 0.14, 'sine', 0.055);
        break;
      case 'goal':
        // Celebratory arpeggio
        playTone(ctx, 523.25, 0, 0.14, 'triangle', 0.08);
        playTone(ctx, 659.25, 0.09, 0.14, 'triangle', 0.08);
        playTone(ctx, 783.99, 0.18, 0.16, 'triangle', 0.085);
        playTone(ctx, 1046.5, 0.27, 0.3, 'sine', 0.095);
        break;
      case 'success':
        playTone(ctx, 659.25, 0, 0.1, 'sine', 0.07);
        playTone(ctx, 783.99, 0.07, 0.15, 'sine', 0.075);
        break;
      case 'error':
        playTone(ctx, 260, 0, 0.14, 'sawtooth', 0.045);
        playTone(ctx, 200, 0.1, 0.18, 'sawtooth', 0.045);
        break;
    }
  } catch {
    // Respect browser audio permission constraints silently
  }
}
