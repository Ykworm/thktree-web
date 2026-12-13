// 运行时状态单写者（ADR-005 语义）：所有状态变更经 store 动作，React 只经
// subscribe/getSnapshot 读。引擎是 store 的私有部件——单流，同一时刻只播一条。

import { PlaybackEngine } from '../engine/playback';
import { FALLBACK_SELECTION_TURNS } from '../script/fallbackSelection';
import { replyFor } from '../script/presets';
import type {
  Branch,
  BranchMode,
  ConclusionDraft,
  RuntimeMessage,
  ScriptBranchOption,
  ScriptTurn,
  StoreState,
  Screen,
  Tab,
  ThemeDef,
  TreeNodeDef,
} from './types';

let seq = 0;
const nid = (prefix: string) => `${prefix}_${++seq}`;

const tabOfScreen = (screen: Screen): Tab =>
  screen === 'notes'
    ? 'notes'
    : screen === 'settings'
      ? 'settings'
      : screen === 'lab'
        ? 'lab'
        : 'themes';

const rootScreenOfTab = (tab: Tab): Screen => tab; // themes→themes, notes→notes, settings→settings

/** 主题内节点 → 运行时 Branch id（稳定，Pin 可跨会话引用） */
const nodeId = (themeId: string, defId: string) => `${themeId}__${defId}`;

const depthOf = (nodes: TreeNodeDef[], n: TreeNodeDef): number => {
  let d = 0;
  let curId: string | null = n.parentId;
  while (curId) {
    const parent = nodes.find((x) => x.id === curId);
    if (!parent) break;
    d++;
    curId = parent.parentId;
  }
  return d;
};

export class TreeStore {
  private engine = new PlaybackEngine();
  private listeners = new Set<() => void>();
  private timers = new Set<ReturnType<typeof setTimeout>>();
  /** 当前流式播放位置（用于 resume） */
  private active: { branchId: string; messageId: string } | null = null;
  private state: StoreState;
  private themes: ThemeDef[];
  private _tree: ThemeDef;

  constructor(themes: ThemeDef[]) {
    this.themes = [...themes];
    this._tree = themes[0];
    // 启动落在主题列表页（1.x：先选/建主题，再进 chat；不自动开演）
    this.state = this.buildState();
  }

  /** 当前主题（面包屑/标题/Pin sourceLabel 用；只读） */
  get tree(): ThemeDef {
    return this._tree;
  }

  /** 全部主题（内置 + 自定义） */
  get allThemes(): ThemeDef[] {
    return this.themes;
  }

  /**
   * 打开主题 → 主题详情页（chat 树 + 搜索）。
   * 同主题重复打开保留进度；换主题重置该主题的节点森林。
   */
  openTheme(themeId: string): void {
    const theme = this.themes.find((t) => t.id === themeId);
    if (!theme) return;
    if (this.state.activeThemeId === themeId && this.state.branches.length > 0) {
      this.goTo('themeDetail');
      return;
    }
    this.timers.forEach((t) => clearTimeout(t));
    this.timers.clear();
    this.engine.interrupt();
    this._tree = theme;
    // buildState 落主题列表（启动用）；打开主题要直接进详情页
    this.state = { ...this.buildState(), screen: 'themeDetail' };
    this.listeners.forEach((fn) => fn());
  }

  /** 新建主题（1.x：先建主题，进详情后再 + 创建会话）；custom 标记供 web 层持久化 */
  addCustomTheme(title: string, restoreId?: string): ThemeDef {
    const theme: ThemeDef = {
      id: restoreId ?? `theme_custom_${Date.now().toString(36)}`,
      title,
      colorIndex: this.themes.length % 5,
      nodes: [],
      custom: true,
    };
    this.themes = [...this.themes, theme];
    this.notify();
    return theme;
  }

  /** web 层启动时从 localStorage 恢复自定义主题 */
  restoreCustomThemes(defs: ThemeDef[]): void {
    for (const d of defs) {
      if (!this.themes.some((t) => t.id === d.id)) {
        this.themes = [...this.themes, { ...d, custom: true }];
      }
    }
    this.notify();
  }

  /** 主题详情页「+」：新建空会话节点（L1 根级），进入即可用 */
  addNode(label = '新会话'): Branch {
    const theme = this._tree;
    const defId = `n_${Date.now().toString(36)}`;
    theme.nodes = [...theme.nodes, { id: defId, label, parentId: null }];
    const nb: Branch = {
      id: nodeId(theme.id, defId),
      label,
      parentBranchId: null,
      depth: 0,
      originMessageId: null,
      script: [],
      cursor: 0,
      awaitingOptionAt: null,
      messages: [],
      conclusion: null,
    };
    this.set({
      branches: [...this.state.branches, nb],
      activeBranchId: this.state.activeBranchId || nb.id,
    });
    return nb;
  }

  /** 该主题可抽取关键词的文本（节点标题 + 剧本正文），Lab 分析用 */
  keywordSourceTexts(themeId?: string): string[] {
    const theme = this.themes.find((t) => t.id === (themeId ?? this.state.activeThemeId));
    if (!theme) return [];
    return theme.nodes.flatMap((n) => [
      n.label,
      ...(n.script ?? []).map((t) => t.content),
    ]);
  }

  private buildState(): StoreState {
    const theme = this._tree;
    const branches: Branch[] = theme.nodes.map((n) => ({
      id: nodeId(theme.id, n.id),
      label: n.label,
      parentBranchId: n.parentId ? nodeId(theme.id, n.parentId) : null,
      depth: depthOf(theme.nodes, n),
      originMessageId: null,
      script: n.script ?? [],
      cursor: 0,
      awaitingOptionAt: null,
      messages: [],
      conclusion: null,
    }));
    const root = branches.find((b) => b.parentBranchId === null);
    return {
      screen: 'themes',
      activeTab: 'themes',
      lastScreenByTab: {},
      navDir: 'fade',
      activeThemeId: theme.id,
      pinnedTreeIds: this.state?.pinnedTreeIds ?? [],
      activeBranchId: root?.id ?? '',
      branches,
      streaming: null,
      merge: {
        stage: 'idle',
        step: 0,
        stepComplete: false,
        content: '',
        card: null,
        excludedBranchIds: [],
        includeDraftIds: [],
      },
      jump: null,
    };
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getSnapshot = (): StoreState => this.state;

  // ---------- 内部工具 ----------

  private set(patch: Partial<StoreState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  private branchOf(branchId: string): Branch {
    const b = this.state.branches.find((x) => x.id === branchId);
    if (!b) throw new Error(`branch not found: ${branchId}`);
    return b;
  }

  private updateBranch(branchId: string, fn: (b: Branch) => Branch): void {
    this.set({
      branches: this.state.branches.map((b) => (b.id === branchId ? fn(b) : b)),
    });
  }

  private patchMessage(branchId: string, messageId: string, patch: Partial<RuntimeMessage>): void {
    this.updateBranch(branchId, (b) => ({
      ...b,
      messages: b.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)),
    }));
  }

  private delay(ms: number, fn: () => void): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
  }

  // ---------- 播放 ----------

  /** 播放分支剧本的下一个 turn；到头或到分叉点即停 */
  playNext(branchId: string): void {
    const b = this.branchOf(branchId);
    if (b.cursor >= b.script.length) return;
    const turn = b.script[b.cursor];

    const msg: RuntimeMessage = {
      id: nid('msg'),
      role: turn.role,
      content: '',
      status: 'streaming',
      turnId: turn.id,
      branches: turn.branches,
      conclusion: turn.conclusion,
    };
    this.updateBranch(branchId, (bb) => ({ ...bb, messages: [...bb.messages, msg] }));

    if (turn.role === 'user') {
      // 用户消息即现（剧本模拟），稍作停顿再续
      this.patchMessage(branchId, msg.id, { content: turn.content, status: 'done' });
      this.updateBranch(branchId, (bb) => ({ ...bb, cursor: bb.cursor + 1 }));
      this.delay(600, () => this.playNext(branchId));
      return;
    }

    this.startAssistantStream(branchId, msg.id, turn);
  }

  private startAssistantStream(branchId: string, messageId: string, turn: ScriptTurn): void {
    this.active = { branchId, messageId };
    this.set({ streaming: { branchId, messageId } });
    this.engine.play(turn.content, {
      onChunk: (full) => this.patchMessage(branchId, messageId, { content: full }),
      onDone: () => this.finishAssistant(branchId, messageId, turn, true),
      onInterrupted: () => {
        this.patchMessage(branchId, messageId, { status: 'interrupted' });
        if (this.active?.messageId === messageId) {
          this.active = null;
          this.set({ streaming: null });
        }
      },
    });
  }

  private finishAssistant(
    branchId: string,
    messageId: string,
    turn: ScriptTurn,
    advance: boolean,
  ): void {
    this.patchMessage(branchId, messageId, { status: 'done' });
    if (this.active?.messageId === messageId) {
      this.active = null;
      this.set({ streaming: null });
    }
    this.updateBranch(branchId, (b) => {
      const next: Branch = { ...b, cursor: advance ? b.cursor + 1 : b.cursor };
      if (turn.conclusion) {
        next.conclusion = { ...turn.conclusion, confirmed: false, originMessageId: messageId };
      }
      if (turn.branches?.length) next.awaitingOptionAt = messageId;
      return next;
    });
    // 分叉点停住等用户；否则自动续
    if (advance && !turn.branches?.length) {
      this.delay(500, () => this.playNext(branchId));
    }
  }

  /** 中断当前流（■ 按钮 / 切分支时） */
  stop(): void {
    this.engine.interrupt();
  }

  /** 从断点继续某条被中断的消息 */
  resume(branchId: string, messageId: string): void {
    if (this.engine.isPlaying) return;
    const b = this.branchOf(branchId);
    const msg = b.messages.find((m) => m.id === messageId);
    if (!msg || msg.status !== 'interrupted') return;
    const turn = b.script.find((t) => t.id === msg.turnId);
    if (!turn) return;

    this.patchMessage(branchId, messageId, { status: 'streaming' });
    this.active = { branchId, messageId };
    this.set({ streaming: { branchId, messageId } });
    // 该 turn 是否仍是剧本待播位：重试过的消息其 turn 已消费，恢复时不得推进 cursor
    const advance = b.script[b.cursor]?.id === msg.turnId;
    const handlers = {
      onChunk: (full: string) => this.patchMessage(branchId, messageId, { content: full }),
      onDone: () => this.finishAssistant(branchId, messageId, turn, advance),
      onInterrupted: () => {
        this.patchMessage(branchId, messageId, { status: 'interrupted' });
        this.active = null;
        this.set({ streaming: null });
      },
    };
    if (!this.engine.resume(turn.content, handlers)) return;
  }

  /** 重试（1.x onRetry/ADR-023 语义的 demo 形态）：清空后重播该条消息原文，不推进剧本 */
  retryMessage(messageId: string): void {
    if (this.engine.isPlaying) return;
    const b = this.branchOf(this.state.activeBranchId);
    const msg = b.messages.find((m) => m.id === messageId);
    if (!msg || msg.role !== 'assistant' || !msg.content) return;

    this.patchMessage(b.id, messageId, { content: '', status: 'streaming' });
    this.active = { branchId: b.id, messageId };
    this.set({ streaming: { branchId: b.id, messageId } });
    const full = msg.content;
    this.engine.play(full, {
      onChunk: (text) => this.patchMessage(b.id, messageId, { content: text }),
      onDone: () => {
        this.patchMessage(b.id, messageId, { status: 'done' });
        if (this.active?.messageId === messageId) {
          this.active = null;
          this.set({ streaming: null });
        }
      },
      onInterrupted: () => {
        this.patchMessage(b.id, messageId, { status: 'interrupted' });
        this.active = null;
        this.set({ streaming: null });
      },
    });
  }

  // ---------- 分支 ----------

  /**
   * 从 messageId 处分叉：复制前缀上下文到新分支，播放分支剧本。
   * - 消息级：optionId 指向 turn.branches 里的选项
   * - 选文级：传 selection（可选 optionId）；消息无专用选项时走树的兜底剧本
   * selection 用于 {selection} 占位插值。
   */
  branchFrom(messageId: string, optionId?: string, selection?: string): void {
    const src = this.branchOf(this.state.activeBranchId);
    const idx = src.messages.findIndex((m) => m.id === messageId);
    if (idx < 0) return;
    const msg = src.messages[idx];

    let opt: ScriptBranchOption | undefined;
    if (selection) {
      opt = msg.branches?.find((o) => o.trigger === 'selection');
      if (!opt && this._tree.selectionFallbackTurns?.length) {
        opt = {
          id: 'opt_selection_fallback',
          label: '针对选中内容深挖',
          trigger: 'selection',
          turns: this._tree.selectionFallbackTurns,
        };
      }
    } else if (optionId) {
      opt = msg.branches?.find((o) => o.id === optionId);
    }
    if (!opt) return;

    this.engine.interrupt(); // 若源分支正在流式，先停

    const script: ScriptTurn[] = opt.turns.map((t) =>
      selection
        ? { ...t, content: t.content.split('{selection}').join(selection) }
        : { ...t },
    );
    const nb: Branch = {
      id: nid('br'),
      label: opt.label,
      parentBranchId: src.id,
      depth: src.depth + 1,
      originMessageId: messageId,
      script,
      cursor: 0,
      awaitingOptionAt: null,
      messages: src.messages.slice(0, idx + 1).map((m) => ({ ...m })),
      conclusion: null,
    };
    this.set({
      branches: [...this.state.branches, nb],
      activeBranchId: nb.id,
      screen: 'chat',
      navDir: 'push', // 1.x 语义：分支 = push 新 chat 页
      jump: null,
    });
    this.delay(300, () => this.playNext(nb.id));
  }

  // ---------- 分支创建方式（1.x BranchMode：总结后 / 原始上下文 / 空白） ----------

  /**
   * 按创建方式开新分支（push 新页）。
   * - 选区入口（selection 非空，1.x：selectedText 直接使用、忽略总结步骤）：
   *   summarize → 前缀 + 选区剧本（AI 围绕选区展开）；raw → 前缀 + 选区为首条 user，等输入；blank → 忽略选区
   * - 对话入口（无 selection）：summarize → 自动生成【对话总结】；raw → 原始上下文整体带过去；blank → 空白
   */
  createBranchByMode(mode: BranchMode, opts?: { selection?: string; sourceMessageId?: string }): void {
    const src = this.branchOf(this.state.activeBranchId);
    const selection = opts?.selection?.trim();
    this.engine.interrupt();

    const copyThrough = (msgId?: string): RuntimeMessage[] => {
      const idx = msgId ? src.messages.findIndex((m) => m.id === msgId) : src.messages.length - 1;
      return src.messages.slice(0, idx + 1).map((m) => ({ ...m }));
    };

    let label: string;
    let messages: RuntimeMessage[];
    let script: ScriptTurn[] = [];
    let originMessageId: string | null = null;

    if (mode === 'blank') {
      // 1.x l10n：branchBlankInitialTitle = 临时会话；跳过 LLM 与标题建议
      label = '临时会话';
      messages = [];
    } else if (selection) {
      originMessageId = opts?.sourceMessageId ?? null;
      if (mode === 'summarize') {
        // 选区 + summarize：前缀保留 + 剧本围绕选区展开（demo 用固定剧本替代 LLM）
        label = '针对选中内容深挖';
        messages = copyThrough(opts?.sourceMessageId);
        script = FALLBACK_SELECTION_TURNS.map((t) => ({
          ...t,
          content: t.content.split('{selection}').join(selection),
        }));
      } else {
        // raw：选区直接作为首条 user 消息，不自动回复（1.x raw 语义）
        label = '原始上下文';
        messages = [...copyThrough(opts?.sourceMessageId)];
        const selMsg: RuntimeMessage = {
          id: nid('msg'),
          role: 'user',
          content: selection,
          status: 'done',
          turnId: 'branch_source',
        };
        messages.push(selMsg);
      }
    } else if (mode === 'summarize') {
      label = '对话总结';
      const summary = summarizeTranscript(src.messages);
      messages = [
        {
          id: nid('msg'),
          role: 'user',
          content: '总结以上对话',
          status: 'done',
          turnId: 'summarize_request',
        },
        {
          id: nid('msg'),
          role: 'assistant',
          content: summary,
          status: 'done',
          turnId: 'summarize_result',
        },
      ];
    } else {
      // raw（对话入口）：原始上下文整体带过去
      label = '原始上下文';
      messages = copyThrough();
    }

    const nb: Branch = {
      id: nid('br'),
      label,
      parentBranchId: src.id,
      depth: src.depth + 1,
      originMessageId,
      script,
      cursor: 0,
      awaitingOptionAt: null,
      messages,
      conclusion: null,
    };
    this.set({
      branches: [...this.state.branches, nb],
      activeBranchId: nb.id,
      screen: 'chat',
      navDir: 'push',
      jump: null,
    });
    if (script.length > 0) this.delay(300, () => this.playNext(nb.id));
  }

  // ---------- 合并（merge-chat spec：≤3 个 chat 合并成新 chat） ----------

  /** 选 2~3 个分支按选择顺序合并（同 msgId 去重——前缀克隆共享 id），创建新分支并 push */
  mergeBranches(ids: string[], title: string): void {
    if (ids.length < 2 || ids.length > 3) return;
    const seen = new Set<string>();
    const messages: RuntimeMessage[] = [];
    for (const id of ids) {
      const b = this.branchOf(id);
      for (const m of b.messages) {
        if (seen.has(m.id)) continue;
        seen.add(m.id);
        messages.push({ ...m });
      }
    }
    const root = this.state.branches.find((b) => b.parentBranchId === null);
    if (!root) return;
    const nb: Branch = {
      id: nid('br'),
      label: title.trim() || '合并分支',
      parentBranchId: root.id,
      depth: 1,
      originMessageId: null,
      script: [], // 合并历史即刻可用，输入框直接继续（1.x autoTriggerReply=false 语义）
      cursor: 0,
      awaitingOptionAt: null,
      messages,
      conclusion: null,
    };
    this.engine.interrupt();
    this.set({
      branches: [...this.state.branches, nb],
      activeBranchId: nb.id,
      screen: 'chat',
      navDir: 'push',
      jump: null,
    });
  }

  // ---------- 导航 ----------

  /** 返回键：有父分支则弹栈回上一页（1.x pop）；false = 已在根，调用方去主题树 */
  popBranch(): boolean {
    const cur = this.branchOf(this.state.activeBranchId);
    if (!cur.parentBranchId) return false;
    this.engine.interrupt();
    this.set({
      activeBranchId: cur.parentBranchId,
      screen: 'chat',
      navDir: 'pop',
      jump: null,
    });
    return true;
  }

  goToBranch(branchId: string, dir: 'push' | 'fade' = 'fade'): void {
    if (!this.state.branches.some((b) => b.id === branchId)) return;
    if (branchId === this.state.activeBranchId && this.state.screen === 'chat') return;
    this.engine.interrupt();
    this.set({ activeBranchId: branchId, screen: 'chat', navDir: dir, jump: null });
    // 进入未开演的节点 chat：剧本自动开播（预置节点/新建空会话则输入框直接可用）
    const b = this.branchOf(branchId);
    if (b.messages.length === 0 && b.cursor < b.script.length && b.script.length > 0) {
      this.delay(250, () => this.playNext(branchId));
    }
  }

  goTo(screen: Screen): void {
    // 任何屏切换都停流：离开 chat/merge 打断对应流；去往 chat 时引擎多半已空闲（interrupt 无副作用）
    if (screen !== this.state.screen) this.engine.interrupt();
    const activeTab = tabOfScreen(screen);
    this.set({
      screen,
      activeTab,
      navDir: 'fade',
      lastScreenByTab: { ...this.state.lastScreenByTab, [activeTab]: screen },
    });
  }

  /** 底部 tab：同 tab 再点回根屏，异 tab 回上次落点 */
  selectTab(tab: Tab): void {
    if (tab === this.state.activeTab) {
      const root = rootScreenOfTab(tab);
      if (this.state.screen !== root) this.goTo(root);
      return;
    }
    const target = this.state.lastScreenByTab[tab] ?? rootScreenOfTab(tab);
    this.goTo(target);
  }

  /** 跳回结论卡/汇合引用的原消息 */
  jumpToMessage(branchId: string, messageId: string): void {
    this.engine.interrupt();
    this.set({
      activeBranchId: branchId,
      screen: 'chat',
      navDir: 'fade',
      jump: { branchId, messageId, nonce: ++seq },
    });
  }

  clearJump(): void {
    if (this.state.jump) this.set({ jump: null });
  }

  // ---------- 用户输入（demo：剧本外的兜底回复） ----------

  sendUser(text: string): void {
    if (this.engine.isPlaying) return;
    const b = this.branchOf(this.state.activeBranchId);
    const userMsg: RuntimeMessage = {
      id: nid('msg'),
      role: 'user',
      content: text,
      status: 'done',
      turnId: 'user_input',
    };
    const reply: RuntimeMessage = {
      id: nid('msg'),
      role: 'assistant',
      content: '',
      status: 'streaming',
      turnId: 'demo_reply',
    };
    this.updateBranch(b.id, (bb) => ({
      ...bb,
      messages: [...bb.messages, userMsg, reply],
    }));
    this.startAssistantStream(b.id, reply.id, {
      id: 'demo_reply',
      role: 'assistant',
      content: replyFor(text),
    });
    // demo 回复的 turn 不在 script 里：finishAssistant 对 conclusion/branches 均无命中，
    // advance 只会把 cursor 推过头——playNext 对 cursor >= length 有守卫，无副作用。
  }

  // ---------- 主题置顶（theme-list spec：长按 → 置顶/取消） ----------

  togglePin(treeId: string): void {
    const cur = this.state.pinnedTreeIds;
    this.set({
      pinnedTreeIds: cur.includes(treeId)
        ? cur.filter((id) => id !== treeId)
        : [...cur, treeId],
    });
  }

  /** web 层启动时从 localStorage 恢复 */
  setPinned(ids: string[]): void {
    this.set({ pinnedTreeIds: ids });
  }

  // ---------- 模型选择（1.x：点标题区弹面板 → switchModel，session 级） ----------

  setModel(model: { id: string; provider: string }): void {
    const b = this.branchOf(this.state.activeBranchId);
    this.updateBranch(b.id, (x) => ({ ...x, model }));
  }

  // ---------- 结论卡 ----------

  confirmConclusion(branchId: string, draft: ConclusionDraft): void {
    this.updateBranch(branchId, (b) => {
      if (!b.conclusion) return b;
      return { ...b, conclusion: { ...draft, confirmed: true, originMessageId: b.conclusion.originMessageId } };
    });
  }

  // ---------- 汇合（PD 4.2） ----------

  startMerge(): void {
    if (this.state.merge.stage !== 'idle') return;
    if (!this._tree.mergeScript?.length) return;
    this.playMergeStep(0);
  }

  private playMergeStep(step: 0 | 1): void {
    const script = this._tree.mergeScript;
    if (!script) return;
    const turn = script[step];
    const base = step === 0 ? '' : this.state.merge.content + '\n\n';
    this.set({ merge: { ...this.state.merge, stage: 'streaming', step, stepComplete: false } });
    this.engine.play(turn.content, {
      onChunk: (full) => this.set({ merge: { ...this.state.merge, content: base + full } }),
      onDone: () => {
        if (step === 0) {
          this.set({ merge: { ...this.state.merge, stage: 'paused', stepComplete: true } });
        } else {
          this.set({
            merge: {
              ...this.state.merge,
              stage: 'done',
              stepComplete: true,
              card: turn.conclusion
                ? { ...turn.conclusion, confirmed: false, originMessageId: 'merge_final' }
                : this.state.merge.card,
            },
          });
        }
      },
      onInterrupted: () =>
        this.set({ merge: { ...this.state.merge, stage: 'paused', stepComplete: false } }),
    });
  }

  /** 中断后续播当前 step（从头重播该步——demo 粒度可接受） */
  resumeMerge(): void {
    const m = this.state.merge;
    if (m.stage !== 'paused' || m.stepComplete) return;
    this.playMergeStep(m.step);
  }

  nextMergeStep(): void {
    const m = this.state.merge;
    if (m.stage !== 'paused' || !m.stepComplete) return;
    this.playMergeStep(1);
  }

  confirmMergeCard(draft: ConclusionDraft): void {
    const card = this.state.merge.card;
    if (!card) return;
    this.set({
      merge: { ...this.state.merge, card: { ...draft, confirmed: true, originMessageId: card.originMessageId } },
    });
  }

  toggleExcludeBranch(branchId: string): void {
    const cur = this.state.merge.excludedBranchIds;
    this.set({
      merge: {
        ...this.state.merge,
        excludedBranchIds: cur.includes(branchId)
          ? cur.filter((id) => id !== branchId)
          : [...cur, branchId],
      },
    });
  }

  toggleIncludeDraft(branchId: string): void {
    const cur = this.state.merge.includeDraftIds;
    this.set({
      merge: {
        ...this.state.merge,
        includeDraftIds: cur.includes(branchId)
          ? cur.filter((id) => id !== branchId)
          : [...cur, branchId],
      },
    });
  }

  /** 汇合结果写回主问题（m1 + m2 作为已完成消息追加） */
  writeBackMerge(): void {
    const m = this.state.merge;
    if (m.stage !== 'done') return;
    const root = this.state.branches.find((b) => b.parentBranchId === null);
    if (!root) return;
    const script = this._tree.mergeScript;
    if (!script || script.length < 2) return;
    const mk = (turn: ScriptTurn): RuntimeMessage => ({
      id: nid('msg'),
      role: turn.role,
      content: turn.content,
      status: 'done',
      turnId: turn.id,
      branches: turn.branches,
      conclusion: turn.conclusion,
    });
    const m1 = mk(script[0]);
    const m2 = mk(script[1]);
    this.updateBranch(root.id, (b) => ({
      ...b,
      messages: [...b.messages, m1, m2],
      conclusion: m.card
        ? { ...m.card, originMessageId: m2.id }
        : b.conclusion,
    }));
    this.set({
      merge: { ...m, stage: 'written' },
      activeBranchId: root.id,
      screen: 'chat',
    });
  }
}

/** 「总结后创建」的 demo 摘要：从真实消息里抽取主题/规模/最新进展（替代 LLM 总结） */
function summarizeTranscript(messages: RuntimeMessage[]): string {
  const users = messages.filter((m) => m.role === 'user');
  const assistants = messages.filter((m) => m.role === 'assistant');
  const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
  const topic = squash(users[0]?.content ?? '（空对话）');
  const latest = squash(assistants[assistants.length - 1]?.content ?? '');
  const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);
  return [
    '【对话总结】',
    `讨论主题：${cut(topic, 40)}`,
    `消息规模：${users.length} 问 / ${assistants.length} 答。`,
    latest ? `最新进展：${cut(latest, 100)}` : '',
    '',
    '（Demo 摘要：正式版由所选模型对完整上下文生成）',
  ]
    .filter(Boolean)
    .join('\n');
}

/** 树的展示顺序：根在前，子分支按创建顺序（DFS） */
export function orderedBranches(branches: Branch[]): Branch[] {
  const out: Branch[] = [];
  const walk = (id: string) => {
    const b = branches.find((x) => x.id === id);
    if (!b) return;
    out.push(b);
    branches.filter((x) => x.parentBranchId === id).forEach((c) => walk(c.id));
  };
  const root = branches.find((b) => b.parentBranchId === null);
  if (root) walk(root.id);
  return out;
}
