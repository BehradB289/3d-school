/**
 * Lightweight zero-dependency Web Audio tactical sound synthesizer for Sadra Hall's Warzone-style mission.
 * Wrapped defensively so blocked autoplay or headless environments never throw console errors.
 */
class SadraTacticalAudio {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    try {
      if (typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /** Realistic triple wooden knock on Sadra Hall's entrance door before the team enters. */
  public playDoorKnock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [0, 0.28, 0.56].forEach((offset, idx) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(195 - idx * 8, t);
        osc.frequency.exponentialRampToValueAtTime(68, t + 0.085);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    } catch {
      // Ignore audio failures
    }
  }

  /** Crisp mechanical double-click of Sadra Hall's wall light switches being turned off. */
  public playLightSwitchClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [0, 0.19].forEach((offset) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1350, t);
        osc.frequency.exponentialRampToValueAtTime(280, t + 0.025);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.07, t + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.036);
      });
    } catch {
      // Ignore
    }
  }

  public playProjectorBoot(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.45);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.56);
    } catch {
      // Ignore audio failures
    }
  }

  public playCommBeep(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1180, now + 0.06);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // Ignore
    }
  }

  public playArmedAlert(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [0, 0.22].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(620, now + offset);
        osc.frequency.exponentialRampToValueAtTime(420, now + offset + 0.16);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.05, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.19);
      });
    } catch {
      // Ignore
    }
  }

  public playMissileStrike(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // Launch turbine rise
      const launchOsc = ctx.createOscillator();
      const launchGain = ctx.createGain();
      launchOsc.type = 'sawtooth';
      launchOsc.frequency.setValueAtTime(160, now);
      launchOsc.frequency.exponentialRampToValueAtTime(680, now + 1.1);
      launchOsc.frequency.exponentialRampToValueAtTime(95, now + 2.5);
      launchGain.gain.setValueAtTime(0.001, now);
      launchGain.gain.linearRampToValueAtTime(0.075, now + 0.2);
      launchGain.gain.exponentialRampToValueAtTime(0.001, now + 2.65);
      launchOsc.connect(launchGain);
      launchGain.connect(ctx.destination);
      launchOsc.start(now);
      launchOsc.stop(now + 2.7);

      // Tactical impact bass boom at t = 2.65s
      const boomTime = now + 2.65;
      const boomOsc = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(115, boomTime);
      boomOsc.frequency.exponentialRampToValueAtTime(28, boomTime + 0.95);
      boomGain.gain.setValueAtTime(0.001, boomTime);
      boomGain.gain.linearRampToValueAtTime(0.18, boomTime + 0.04);
      boomGain.gain.exponentialRampToValueAtTime(0.001, boomTime + 1.0);
      boomOsc.connect(boomGain);
      boomGain.connect(ctx.destination);
      boomOsc.start(boomTime);
      boomOsc.stop(boomTime + 1.05);
    } catch {
      // Ignore
    }
  }

  public playVictoryFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.08, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    } catch {
      // Ignore
    }
  }
}

export const sadraAudio = new SadraTacticalAudio();
