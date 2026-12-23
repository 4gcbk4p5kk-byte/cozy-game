/* ==========================================================================
   COZY KITCHEN — Moteur Audio ASMR Procédural (Web Audio API)
   100 % natif iPad & iPhone (aucun fichier mp3 externe requis)
   ========================================================================== */

(function (global) {
  'use strict';

  class CozyAudio {
    constructor() {
      this.ctx = null;
      this.soundOn = true;
      this.musicOn = false;
      this.musicTimer = null;
      this.chordIndex = 0;
      this.noiseBuffer = null;
    }

    ensure() {
      if (!this.soundOn && !this.musicOn) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = this.ctx.sampleRate * 1.2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensure();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    }

    playNoise({ dur = 0.12, filterFreq = 1200, filterType = 'bandpass', q = 1.4, gain = 0.18, delay = 0 }) {
      if (!this.soundOn) return;
      const ctx = this.ensure();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(q, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gain, now + Math.min(0.015, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    }

    playTone({ freq = 440, endFreq = null, dur = 0.2, type = 'sine', gain = 0.12, delay = 0 }) {
      if (!this.soundOn) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gain, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    // 1. Découpe ASMR sur planche en bois
    playChop() {
      this.playTone({ freq: 210, endFreq: 95, dur: 0.075, type: 'triangle', gain: 0.22 });
      this.playNoise({ dur: 0.06, filterFreq: 2600, filterType: 'highpass', gain: 0.14 });
    }

    // 2. Éplucher / trancher un fruit juteux
    playSlice() {
      this.playNoise({ dur: 0.09, filterFreq: 3200, filterType: 'bandpass', q: 2.0, gain: 0.16 });
      this.playTone({ freq: 520, endFreq: 310, dur: 0.07, type: 'sine', gain: 0.08 });
    }

    // 3. Casser un œuf (coquille + plouf doux)
    playCrack() {
      this.playNoise({ dur: 0.055, filterFreq: 4200, filterType: 'highpass', gain: 0.24 });
      this.playNoise({ dur: 0.05, filterFreq: 2800, filterType: 'bandpass', gain: 0.16, delay: 0.045 });
      this.playTone({ freq: 340, endFreq: 180, dur: 0.11, type: 'sine', gain: 0.11, delay: 0.07 });
    }

    // 4. Verser farine / lait / café (ASMR liquide ou poudre douce)
    playPour(isPowder) {
      if (isPowder) {
        this.playNoise({ dur: 0.11, filterFreq: 1800, filterType: 'bandpass', q: 0.9, gain: 0.09 });
      } else {
        const pitch = 520 + Math.random() * 240;
        this.playNoise({ dur: 0.11, filterFreq: 1400, filterType: 'bandpass', q: 1.5, gain: 0.11 });
        this.playTone({ freq: pitch, endFreq: pitch + 160, dur: 0.09, type: 'sine', gain: 0.045 });
      }
    }

    // 5. Mélanger au fouet / cuillère en bois
    playMix() {
      this.playNoise({ dur: 0.09, filterFreq: 920 + Math.random() * 350, filterType: 'bandpass', q: 2.2, gain: 0.09 });
    }

    // 6. Pétrir / étaler au rouleau
    playKnead() {
      this.playTone({ freq: 145, endFreq: 85, dur: 0.09, type: 'sine', gain: 0.14 });
      this.playNoise({ dur: 0.08, filterFreq: 680, filterType: 'lowpass', gain: 0.12 });
    }

    // 7. Remplir un moule / poser une garniture (pop crémeux)
    playPlop() {
      this.playTone({ freq: 290, endFreq: 540, dur: 0.085, type: 'sine', gain: 0.13 });
    }

    // 8. Poche à douille (crème douce)
    playPipe() {
      this.playNoise({ dur: 0.075, filterFreq: 1100, filterType: 'lowpass', gain: 0.08 });
    }

    // 9. Crépitement doux de cuisson / four chaud
    playSizzle() {
      this.playNoise({ dur: 0.18, filterFreq: 3800, filterType: 'highpass', gain: 0.065 });
    }

    // 10. Clochette chaude de fin de cuisson (Ding!)
    playOvenDing() {
      this.playTone({ freq: 1046.5, dur: 0.55, type: 'sine', gain: 0.16 });
      this.playTone({ freq: 1568, dur: 0.45, type: 'sine', gain: 0.09, delay: 0.02 });
    }

    // 11. Papier kraft / ruban d'emballage
    playWrap() {
      this.playNoise({ dur: 0.12, filterFreq: 2500, filterType: 'bandpass', q: 1.1, gain: 0.14 });
      this.playTone({ freq: 620, endFreq: 880, dur: 0.14, type: 'triangle', gain: 0.08, delay: 0.06 });
    }

    // 12. Clochette d'entrée de la boulangerie
    playDoorBell() {
      this.playTone({ freq: 784, dur: 0.35, type: 'sine', gain: 0.11 });
      this.playTone({ freq: 1046.5, dur: 0.48, type: 'sine', gain: 0.11, delay: 0.14 });
    }

    // 13. Pièces & caisse enregistreuse
    playCoin() {
      this.playTone({ freq: 987.77, dur: 0.14, type: 'sine', gain: 0.12 });
      this.playTone({ freq: 1318.51, dur: 0.28, type: 'sine', gain: 0.13, delay: 0.09 });
    }

    // 14. Étape réussie / étincelle cosy
    playSuccess() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.playTone({ freq: f, dur: 0.28, type: 'triangle', gain: 0.09, delay: idx * 0.065 });
      });
    }

    // Musique d'ambiance café lo-fi ultra douce (accords de piano feutré)
    toggleMusic() {
      this.musicOn = !this.musicOn;
      if (this.musicOn) {
        this.unlock();
        this.startMusicLoop();
      } else if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      return this.musicOn;
    }

    startMusicLoop() {
      if (this.musicTimer) clearInterval(this.musicTimer);
      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0],  // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0]   // G6
      ];
      const playChord = () => {
        if (!this.musicOn) return;
        const ctx = this.ensure();
        if (!ctx) return;
        const notes = chords[this.chordIndex % chords.length];
        this.chordIndex++;
        notes.forEach((f, i) => {
          const now = ctx.currentTime + i * 0.11;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(0.024, now + 0.08);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 2.5);
        });
      };
      playChord();
      this.musicTimer = setInterval(playChord, 2700);
    }
  }

  global.CozyAudio = new CozyAudio();
})(window);
