type SoundType = "click" | "start_challenge" | "win" | "loss" | "countdown" | "registered" | "bell";

interface Tone {
  hz: number;
  /** Slide to this pitch. */
  to?: number;
  /** Seconds from now. */
  at?: number;
  secs?: number;
  wave?: OscillatorType;
  volume?: number;
}

const MUTED_KEY = "quiz-sound-off";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bellLoopTimer: ReturnType<typeof setInterval> | null = null;
  private ringTimer: ReturnType<typeof setInterval> | null = null;
  private ringStop: ReturnType<typeof setTimeout> | null = null;
  private ringOut: GainNode | null = null;
  /** The ringtone the player wears (Your look). Anything unknown rings the Arena bell. */
  ringStyle = "Arena bell";

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  get muted(): boolean {
    return localStorage.getItem(MUTED_KEY) === "1";
  }

  set muted(off: boolean) {
    localStorage.setItem(MUTED_KEY, off ? "1" : "0");
  }

  /** One plain note. Never throws: a browser without sound just stays quiet. */
  tone({ hz, to, at = 0, secs = 0.14, wave = "triangle", volume = 0.13 }: Tone): void {
    if (this.muted) return;
    try {
      const ctx = this.getCtx();
      ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + at;
      osc.type = wave;
      osc.frequency.setValueAtTime(hz, start);
      if (to) osc.frequency.exponentialRampToValueAtTime(to, start + secs);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + secs);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + secs);
    } catch {
      /* no sound here */
    }
  }

  play(type: SoundType = "click"): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    // BASIC VOLUME
    gain.gain.setValueAtTime(0.15, ctx.currentTime);

    // 🔊 SOUND TYPES
    switch (type) {
      case "click":
        osc.type = "square";
        osc.frequency.setValueAtTime(900, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
        break;

      case "start_challenge":
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        break;

      case "win": {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(500, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.25);

        // add a second OSC for harmony
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.type = "square";
        osc2.frequency.setValueAtTime(800, ctx.currentTime);
        gain2.gain.setValueAtTime(0.1, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc2.start();
        osc2.stop(ctx.currentTime + 0.25);
        break;
      }

      case "loss":
        osc.type = "square";
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        break;

      case "countdown":
        osc.type = "sine";
        osc.frequency.setValueAtTime(1000, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        break;

      case "bell": {
        // Deep bell strike — sine with fast attack, slow decay (battle setup feel)
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.6);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

        // Overtone for metallic bell texture
        const bellOsc2 = ctx.createOscillator();
        const bellGain2 = ctx.createGain();
        bellOsc2.connect(bellGain2);
        bellGain2.connect(ctx.destination);
        bellOsc2.type = "sine";
        bellOsc2.frequency.setValueAtTime(1320, ctx.currentTime);
        bellGain2.gain.setValueAtTime(0.08, ctx.currentTime);
        bellGain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        bellOsc2.start();
        bellOsc2.stop(ctx.currentTime + 0.4);
        break;
      }

      case "registered": {
        // Game-like rising tone with 3 oscillators (reward / level-up feel)

        // OSC 1
        osc.type = "square";
        osc.frequency.setValueAtTime(500, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.15);

        // OSC 2 - slightly higher pitch for sparkle
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.connect(g2);
        g2.connect(ctx.destination);

        o2.type = "triangle";
        o2.frequency.setValueAtTime(900, ctx.currentTime);
        o2.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + 0.18);
        g2.gain.setValueAtTime(0.08, ctx.currentTime);
        g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

        // OSC 3 - sparkle ping (tiny)
        const o3 = ctx.createOscillator();
        const g3 = ctx.createGain();
        o3.connect(g3);
        g3.connect(ctx.destination);

        o3.type = "sine";
        o3.frequency.setValueAtTime(1800, ctx.currentTime);
        o3.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.1);
        g3.gain.setValueAtTime(0.05, ctx.currentTime);
        g3.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

        o2.start();
        o2.stop(ctx.currentTime + 0.18);

        o3.start();
        o3.stop(ctx.currentTime + 0.1);

        // MAIN OSC LIFETIME
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        break;
      }

      default:
        // fallback: soft click
        osc.type = "sine";
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    }

    // START + STOP
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  }

  /**
   * The "Arena bell" ring for a challenge that has just come in: two bell
   * strikes, high then higher, twice, then a short rest, with a buzz on phones.
   * Rings for `forMs` at most, then goes quiet. Silent when sound is off.
   * Browsers keep sound off until the page has been tapped once: then it only buzzes.
   */
  startRing(forMs = 20_000): void {
    this.stopRing();
    if (this.muted) return;
    let master: GainNode | null = null;
    try {
      const ctx = this.getCtx();
      ctx.resume().catch(() => {});
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp).connect(ctx.destination);
    } catch {
      master = null;
    }
    this.ringOut = master;
    const round = () => {
      try { navigator.vibrate?.([180, 80, 180]); } catch { /* no buzz here */ }
      const ctx = this.ctx;
      // Not allowed to play yet: skip, so rounds don't pile up for later.
      if (!ctx || !master || ctx.state !== "running") return;
      const t = ctx.currentTime + 0.03;
      this.ringRound(master!, t, this.ringStyle);
    };
    round();
    this.ringTimer = setInterval(round, 2400);
    this.ringStop = setTimeout(() => this.stopRing(), forMs);
  }

  stopRing(): void {
    const wasRinging = this.ringTimer !== null;
    if (this.ringTimer !== null) clearInterval(this.ringTimer);
    if (this.ringStop !== null) clearTimeout(this.ringStop);
    this.ringTimer = null;
    this.ringStop = null;
    const out = this.ringOut;
    this.ringOut = null;
    if (out && this.ctx) {
      try {
        out.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
        setTimeout(() => { try { out.disconnect(); } catch { /* gone */ } }, 300);
      } catch { /* gone */ }
    }
    if (wasRinging) {
      try { navigator.vibrate?.(0); } catch { /* no buzz here */ }
    }
  }

  /** One round of a ringtone. The Arena bell is the default and stays exactly as it was. */
  private ringRound(out: GainNode, t: number, style: string): void {
    if (style === "Rising call") [784, 988, 1175, 1568].forEach((hz, i) => this.strike(out, t + i * 0.16, hz));
    else if (style === "Pulse alarm") [0, 0.14, 0.28, 0.7, 0.84, 0.98].forEach((d) => this.strike(out, t + d, 1046.5));
    else if (style === "Royal fanfare") ([[0, 784], [0.15, 784], [0.3, 1046.5], [0.72, 1318.5], [0.9, 1568]] as const).forEach(([d, hz]) => this.strike(out, t + d, hz));
    else [0, 0.2, 0.6, 0.8].forEach((d, i) => this.strike(out, t + d, i % 2 ? 1318.5 : 987.8));
  }

  /** Plays one round of a ringtone, to hear it before wearing it. */
  previewRing(style: string): void {
    if (this.muted || this.ringTimer !== null) return;
    try {
      const ctx = this.getCtx();
      ctx.resume().catch(() => {});
      if (ctx.state !== "running") return;
      const out = ctx.createGain();
      out.gain.value = 0.7;
      out.connect(ctx.destination);
      this.ringRound(out, ctx.currentTime + 0.03, style);
      setTimeout(() => { try { out.disconnect(); } catch { /* gone */ } }, 2600);
    } catch { /* no sound here */ }
  }

  /** One bell strike with its overtones: quick start, natural fade. */
  private strike(out: GainNode, at: number, hz: number): void {
    const ctx = this.ctx!;
    for (const [mult, part] of [[1, 1], [2, 0.42], [3.01, 0.2], [4.17, 0.1]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const secs = 1.3 / Math.sqrt(mult);
      osc.type = "sine";
      osc.frequency.setValueAtTime(hz * mult, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.22 * part, at + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + secs);
      osc.connect(gain).connect(out);
      osc.start(at);
      osc.stop(at + secs + 0.05);
    }
  }

  /** Starts a repeating bell every `intervalMs` ms (default 2.5s) during challenge setup */
  startBellLoop(intervalMs = 2500): void {
    this.stopBellLoop(); // clear any existing loop
    this.play("bell");
    this.bellLoopTimer = setInterval(() => this.play("bell"), intervalMs);
  }

  /** Stops the repeating bell loop */
  stopBellLoop(): void {
    if (this.bellLoopTimer !== null) {
      clearInterval(this.bellLoopTimer);
      this.bellLoopTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
