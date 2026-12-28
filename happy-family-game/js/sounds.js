/* Happy Family — Zero-dependency Web Audio Cartoon Sound Engine */
window.SoundFX = (() => {
  let ctx = null;
  let enabled = true;
  let musicTimer = null;

  function getCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur = 0.12, type = 'sine', vol = 0.14, delay = 0, slideTo = null) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    isEnabled: () => enabled,
    setEnabled(val) {
      enabled = !!val;
      if (!enabled) this.stopRadio();
    },
    toggle() {
      this.setEnabled(!enabled);
      if (enabled) this.pop();
      return enabled;
    },
    pop() {
      tone(520, 0.08, 'sine', 0.14, 0, 760);
    },
    coin() {
      tone(880, 0.08, 'triangle', 0.14, 0);
      tone(1320, 0.14, 'triangle', 0.14, 0.07);
    },
    heart() {
      tone(523, 0.09, 'sine', 0.13, 0);
      tone(659, 0.09, 'sine', 0.13, 0.07);
      tone(784, 0.14, 'sine', 0.13, 0.14);
    },
    chomp() {
      tone(240, 0.06, 'square', 0.08, 0, 140);
      tone(320, 0.07, 'square', 0.08, 0.07, 180);
    },
    oops() {
      tone(300, 0.12, 'sawtooth', 0.09, 0, 170);
      tone(190, 0.18, 'sawtooth', 0.09, 0.1, 120);
    },
    horn() {
      tone(440, 0.12, 'sawtooth', 0.1, 0);
      tone(554, 0.12, 'sawtooth', 0.1, 0);
      tone(440, 0.14, 'sawtooth', 0.1, 0.16);
      tone(554, 0.14, 'sawtooth', 0.1, 0.16);
    },
    bell() {
      [1046, 1318, 1046, 1318].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, i * 0.12));
    },
    shutter() {
      tone(900, 0.04, 'square', 0.07, 0, 300);
      tone(1200, 0.05, 'triangle', 0.08, 0.05, 600);
    },
    animal(type) {
      if (type === 'lion') {
        tone(170, 0.32, 'sawtooth', 0.12, 0, 95);
        tone(140, 0.25, 'sawtooth', 0.1, 0.18, 80);
      } else if (type === 'elephant') {
        tone(340, 0.22, 'sawtooth', 0.11, 0, 720);
        tone(680, 0.2, 'triangle', 0.11, 0.16, 420);
      } else if (type === 'monkey') {
        tone(680, 0.09, 'sine', 0.13, 0, 960);
        tone(720, 0.09, 'sine', 0.13, 0.11, 1040);
        tone(660, 0.11, 'sine', 0.13, 0.22, 920);
      } else if (type === 'penguin') {
        tone(760, 0.08, 'square', 0.07, 0, 580);
        tone(840, 0.1, 'square', 0.07, 0.1, 620);
      } else {
        tone(460, 0.12, 'triangle', 0.12, 0, 620);
        tone(620, 0.14, 'triangle', 0.12, 0.12, 740);
      }
    },
    lullaby() {
      const notes = [392, 493, 587, 493, 523, 440, 392];
      notes.forEach((n, i) => tone(n, 0.28, 'sine', 0.1, i * 0.26));
    },
    fanfare() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => tone(n, i === 3 ? 0.34 : 0.12, 'triangle', 0.14, i * 0.1));
    },
    startRadio() {
      this.stopRadio();
      const melody = [523, 587, 659, 784, 659, 587, 523, 392, 440, 523, 587, 659, 587, 523, 440, 392];
      let idx = 0;
      musicTimer = setInterval(() => {
        if (!enabled) return;
        tone(melody[idx % melody.length], 0.16, 'triangle', 0.06, 0);
        idx++;
      }, 260);
    },
    stopRadio() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    }
  };
})();
