// sounds.ts

// Use a single AudioContext for performance.
let audioContext: AudioContext | null = null;

const getAudioContext = () => {
  if (typeof window !== 'undefined' && !audioContext) {
    try {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.error("Web Audio API is not supported in this browser.", e);
    }
  }
  return audioContext;
};

const playTone = (freq: number, duration: number, type: OscillatorType = 'sine', startTimeOffset = 0) => {
  const ctx = getAudioContext();
  if (!ctx) return;

  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, ctx.currentTime + startTimeOffset);
  
  // Volume envelope to prevent clicks
  gainNode.gain.setValueAtTime(0, ctx.currentTime + startTimeOffset);
  gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + startTimeOffset + 0.01); // Quick fade in
  gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startTimeOffset + duration); // Fade out

  oscillator.start(ctx.currentTime + startTimeOffset);
  oscillator.stop(ctx.currentTime + startTimeOffset + duration);
};


export const playSound = (soundName: string) => {
  try {
    if (typeof window === 'undefined' || localStorage.getItem('insta-note-bot-muted') === 'true') {
      return;
    }

    const ctx = getAudioContext();
    if (!ctx) return;

    // Ensure audio context is resumed if it was suspended by browser policy
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    switch (soundName) {
      case 'click':
        playTone(880, 0.05, 'triangle');
        break;
      case 'open':
        playTone(440, 0.1, 'sine');
        playTone(660, 0.1, 'sine');
        break;
      case 'close':
        playTone(660, 0.1, 'sine');
        playTone(440, 0.1, 'sine');
        break;
      case 'delete':
        playTone(220, 0.15, 'square');
        break;
      case 'success':
        playTone(523.25, 0.1, 'sine'); // C5
        playTone(659.25, 0.1, 'sine', 0.1); // E5
        break;
      case 'toggleOn':
        playTone(783.99, 0.08, 'sine'); // G5
        break;
      case 'toggleOff':
        playTone(659.25, 0.08, 'sine'); // E5
        break;
      case 'copy':
        playTone(1200, 0.05, 'square');
        break;
      case 'sold':
        // Replicating the classic cash register "Cha-Ching!" sound.
        // "Cha" part - two quick, metallic sounds
        playTone(800, 0.04, 'square');
        playTone(1000, 0.04, 'square', 0.05);

        // "Ching" part - a clear, high-pitched bell ring
        playTone(2500, 0.5, 'triangle', 0.05);
        break;
      default:
        // console.warn(`Sound "${soundName}" not found.`);
    }
  } catch (e) {
    console.error("Could not play sound:", e);
  }
};