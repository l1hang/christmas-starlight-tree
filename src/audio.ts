/**
 * 微信移动端音频管理器
 * - 若配置了自定义 mp3 且可加载，则优先播放自定义音频
 * - 否则自动使用 Web Audio API 演奏空灵柔和的八音盒圣诞旋律（零外部音频依赖，永不静音）
 */

declare global {
  interface Window {
    WeixinJSBridge?: {
      invoke: (api: string, params: Record<string, unknown>, cb: () => void) => void;
    };
  }
}

// 经典圣诞旋律《We Wish You a Merry Christmas》八音盒音符表 [频率Hz, 拍数]
const MUSIC_BOX_NOTES: Array<[number, number]> = [
  [392.0, 1], // G4
  [523.25, 1], // C5
  [523.25, 0.5],
  [587.33, 0.5], // D5
  [523.25, 0.5],
  [493.88, 0.5], // B4
  [440.0, 1], // A4
  [440.0, 1],
  [440.0, 1],
  [587.33, 1], // D5
  [587.33, 0.5],
  [659.25, 0.5], // E5
  [587.33, 0.5],
  [523.25, 0.5], // C5
  [493.88, 1], // B4
  [392.0, 1], // G4
  [392.0, 1],
  [659.25, 1], // E5
  [659.25, 0.5],
  [698.46, 0.5], // F5
  [659.25, 0.5],
  [587.33, 0.5], // D5
  [523.25, 1], // C5
  [440.0, 1], // A4
  [392.0, 0.5],
  [392.0, 0.5],
  [440.0, 1],
  [587.33, 1],
  [493.88, 1],
  [523.25, 2],
  [0, 1] // 休止
];

export class ChristmasAudio {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private timerId: number | null = null;
  private noteIndex = 0;
  private playing = false;
  private usingCustomFile = false;
  private readonly volume: number;

  constructor(customUrl: string, volume = 0.55) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (customUrl && customUrl.trim().length > 0) {
      const el = new Audio(customUrl);
      el.loop = true;
      el.preload = 'auto';
      el.volume = this.volume;
      el.addEventListener('error', () => {
        // 自定义音频加载失败时自动降级到八音盒
        this.usingCustomFile = false;
        this.audioEl = null;
        if (this.playing) {
          this.startMusicBox();
        }
      });
      this.audioEl = el;
      this.usingCustomFile = true;
    }

    // 微信内置浏览器自动音频通道预热
    document.addEventListener(
      'WeixinJSBridgeReady',
      () => {
        if (this.audioEl && this.playing) {
          this.audioEl.play().catch(() => {});
        }
      },
      false
    );
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public async start(): Promise<void> {
    if (this.playing) return;
    this.playing = true;

    if (this.usingCustomFile && this.audioEl) {
      try {
        await this.audioEl.play();
        return;
      } catch {
        // 如果播放失败，优雅回退至内置八音盒
        this.usingCustomFile = false;
      }
    }
    this.startMusicBox();
  }

  public pause(): void {
    this.playing = false;
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public async toggle(): Promise<boolean> {
    if (this.playing) {
      this.pause();
    } else {
      await this.start();
    }
    return this.playing;
  }

  private ensureContext(): AudioContext | null {
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private startMusicBox(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.timerId !== null) return;
    this.scheduleNextNote();
  }

  private scheduleNextNote(): void {
    if (!this.playing) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const [freq, beats] = MUSIC_BOX_NOTES[this.noteIndex];
    this.noteIndex = (this.noteIndex + 1) % MUSIC_BOX_NOTES.length;

    const beatMs = 420;
    const durationSec = (beats * beatMs) / 1000;

    if (freq > 0) {
      this.playBellTone(ctx, freq, Math.max(0.8, durationSec * 1.6));
    }

    this.timerId = window.setTimeout(() => {
      this.timerId = null;
      this.scheduleNextNote();
    }, beats * beatMs);
  }

  private playBellTone(ctx: AudioContext, freq: number, decaySec: number): void {
    const now = ctx.currentTime;

    // 基音 + 八音盒清脆泛音
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const peak = 0.14 * this.volume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.22, now);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + decaySec + 0.05);
    osc2.stop(now + decaySec + 0.05);
  }
}
