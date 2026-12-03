// Original sounds, synthesized with WebAudio — no audio files, no network.
// Everything is a short oscillator blip, created only after the player interacts.
export function createSound(state) {
  let ctx = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function blip(freq, dur, type, gain) {
    if (state.muted) return;
    const audio = ensure();
    if (!audio) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.08, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  }

  return {
    unlock() { ensure(); },
    click() { blip(660, 0.06, 'triangle', 0.05); },
    build() { blip(520, 0.08, 'triangle', 0.07); setTimeout(() => blip(780, 0.1, 'triangle', 0.07), 70); },
    deny() { blip(180, 0.12, 'square', 0.05); },
    coin() { blip(1180, 0.09, 'sine', 0.06); setTimeout(() => blip(1560, 0.12, 'sine', 0.05), 50); },
  };
}
