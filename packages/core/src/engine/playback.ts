// 回放引擎：按固定节奏吐 chunk，接口刻意贴近 SSE 流（chunk → 渲染 → 缓冲）。
// 将来接真实 provider 时，用 fetch + ReadableStream 替换本类的 play() 数据源，
// 上层 store / UI 的 onChunk 管线不变。

export interface PlaybackHandlers {
  /** full = 从头到当前的完整文本（与 SSE 增量拼接后的视图一致） */
  onChunk: (full: string) => void;
  onDone: () => void;
  onInterrupted?: () => void;
}

const TICK_MS = 30;
/** 每 5 字符约 1 tick；总时长钳制在 1.2s ~ 7.2s，观感接近真实 LLM 流速 */
const MIN_TICKS = 40;
const MAX_TICKS = 240;

export class PlaybackEngine {
  private text = '';
  private offset = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private handlers: PlaybackHandlers | null = null;

  get isPlaying(): boolean {
    return this.timer !== null;
  }

  play(text: string, handlers: PlaybackHandlers): void {
    this.cancelTimer();
    this.text = text;
    this.offset = 0;
    this.handlers = handlers;
    this.startTimer();
  }

  /**
   * 从断点继续：text 与引擎持有的文本一致则续播，否则视为新文本从头播。
   * 返回 false 仅当已有流在播（单流约束）。
   */
  resume(text: string, handlers: PlaybackHandlers): boolean {
    if (this.timer) return false;
    if (this.text !== text || this.offset >= this.text.length) {
      this.play(text, handlers);
      return true;
    }
    this.handlers = handlers;
    this.startTimer();
    return true;
  }

  interrupt(): boolean {
    if (!this.timer) return false;
    this.cancelTimer();
    this.handlers?.onInterrupted?.();
    return true;
  }

  private startTimer(): void {
    const remaining = this.text.length - this.offset;
    // 总时长按内容长度定（约 5 字符/tick，钳制 1.2s~7.2s）；进度按真实流逝时间计算——
    // 即使定时器被浏览器节流（隐藏页 1s+/次），总时长与内容推进仍准确。
    const durationMs = Math.min(MAX_TICKS, Math.max(MIN_TICKS, Math.round(remaining / 5))) * TICK_MS;
    const start = Date.now();
    const baseOffset = this.offset;
    this.timer = setInterval(() => {
      const progress = Math.min(1, (Date.now() - start) / durationMs);
      this.offset = Math.min(
        this.text.length,
        baseOffset + Math.round((this.text.length - baseOffset) * progress),
      );
      this.handlers?.onChunk(this.text.slice(0, this.offset));
      if (this.offset >= this.text.length) {
        this.cancelTimer();
        this.handlers?.onDone();
      }
    }, TICK_MS);
  }

  private cancelTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
