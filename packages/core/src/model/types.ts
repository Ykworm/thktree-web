// 领域模型：剧本（静态）与运行时状态（动态）两层。
// 剧本是纯数据——将来接真实 provider 时，用远端返回替换 script 数据源即可，引擎与 store 不动。

export type Role = 'user' | 'assistant';

/** 结论卡三字段（PRODUCT-DIRECTION 4.1） */
export interface ConclusionDraft {
  conclusion: string;
  basis: string;
  openQuestions: string;
}

/** 剧本里的分支选项：挂在某条消息上的分叉点 */
export interface ScriptBranchOption {
  id: string;
  label: string;
  /** message = 消息级分支；selection = 划选文字后触发（content 中可用 {selection} 占位） */
  trigger: 'message' | 'selection';
  /** 该分支的完整剧本（线性序列，其内部消息可继续携带 branches） */
  turns: ScriptTurn[];
}

export interface ScriptTurn {
  id: string;
  role: Role;
  content: string;
  /** 非空即分叉点：播放到此暂停，等待用户选择 */
  branches?: ScriptBranchOption[];
  /** 该分支结尾由 AI 起草的结论卡 */
  conclusion?: ConclusionDraft;
}

export interface ScriptTree {
  id: string;
  /** 主题名（面包屑根段） */
  title: string;
  /** 主线剧本 */
  rootScript: ScriptTurn[];
  /** 回到主问题的汇合剧本：[0] 汇合分析，[1] 最终结论（带结论卡） */
  mergeScript: ScriptTurn[];
  /** 选文分支兜底剧本：消息未挂专用 selection 选项时使用（{selection} 插值） */
  selectionFallbackTurns?: ScriptTurn[];
}

export type MessageStatus = 'streaming' | 'done' | 'interrupted';

export interface RuntimeMessage {
  id: string;
  role: Role;
  content: string;
  status: MessageStatus;
  turnId: string;
  /** 从 turn 拷贝：该消息是否携带分叉点 */
  branches?: ScriptBranchOption[];
  /** 从 turn 拷贝：该消息是否附带结论卡草稿 */
  conclusion?: ConclusionDraft;
}

/** 结论卡运行时态：AI 草稿 → 用户确认（PD 4.2 硬性要求：区分两者） */
export interface ConclusionCard extends ConclusionDraft {
  confirmed: boolean;
  originMessageId: string;
}

export interface Branch {
  id: string;
  label: string;
  parentBranchId: string | null;
  depth: number;
  /** 从哪条消息分出来的（选文分支时为划选消息） */
  originMessageId: string | null;
  script: ScriptTurn[];
  /** 下一个待播放的 turn 下标 */
  cursor: number;
  /** 非空 = 播放停在此消息等待分支选择 */
  awaitingOptionAt: string | null;
  messages: RuntimeMessage[];
  conclusion: ConclusionCard | null;
  /** 本 chat 选择的模型（1.x session 级 provider/model；未选 = 全局默认） */
  model?: { id: string; provider: string };
}

export type MergeStage = 'idle' | 'streaming' | 'paused' | 'done' | 'written';

export interface MergeState {
  stage: MergeStage;
  /** 当前播放 mergeScript 的第几步 */
  step: 0 | 1;
  /** 当前 step 是否已播完（paused 时区分「中断待续」与「本步完成待下一步」） */
  stepComplete: boolean;
  content: string;
  card: ConclusionCard | null;
  /** 不带入某个已确认分支（PD 4.2：允许不带入） */
  excludedBranchIds: string[];
  /** 主动带入的未确认 AI 草稿（默认排除，PD 4.2：区分确认/推测） */
  includeDraftIds: string[];
}

export type Screen =
  | 'themes'
  | 'themeDetail'
  | 'fullTree'
  | 'chat'
  | 'merge'
  | 'notes'
  | 'settings'
  | 'lab';

export type Tab = 'themes' | 'notes' | 'settings' | 'lab';

/** 页面切换方向（1.x：分支 = context.push 新 chat 页，返回 = pop） */
export type NavDir = 'push' | 'pop' | 'fade';

/** 分支创建方式（1.x BranchMode：title_suggestion_screen.dart） */
export type BranchMode = 'summarize' | 'raw' | 'blank';

/** 主题内的一个会话节点（chat 树的一层；parentId 构成树） */
export interface TreeNodeDef {
  id: string;
  label: string;
  parentId: string | null;
  /** 该节点 chat 的剧本（空 = 进入后输入框直接可用） */
  script?: ScriptTurn[];
}

/** 主题（1.x ThemeEntity）：持有 chat 树定义；custom = 用户创建（web 层持久化） */
export interface ThemeDef {
  id: string;
  title: string;
  /** 卡片圆点/图标色（palette 序号） */
  colorIndex: number;
  nodes: TreeNodeDef[];
  /** 结论汇合剧本（仅部分主题有；无则隐藏「回到主问题」入口） */
  mergeScript?: ScriptTurn[];
  /** 选文分支兜底剧本（{selection} 插值） */
  selectionFallbackTurns?: ScriptTurn[];
  custom?: boolean;
}

export interface StoreState {
  screen: Screen;
  activeTab: Tab;
  /** 各 tab 的落点屏：切走再切回时回到原处 */
  lastScreenByTab: Partial<Record<Tab, Screen>>;
  /** 最近一次导航方向，ChatScreen 据此选进场动画 */
  navDir: NavDir;
  /** 当前主题（主题详情/面包屑/Pin sourceLabel 用） */
  activeThemeId: string;
  /** 置顶主题 id（theme-list spec：pinned DESC 排序；web 层持久化） */
  pinnedTreeIds: string[];
  /** 当前 chat 节点（未进入时为 ''） */
  activeBranchId: string;
  branches: Branch[];
  /** 当前流式消息位置（全剧院单流） */
  streaming: { branchId: string; messageId: string } | null;
  merge: MergeState;
  /** 一次性的「跳回原消息」指令，ChatScreen 消费后调用 clearJump */
  jump: { branchId: string; messageId: string; nonce: number } | null;
}
