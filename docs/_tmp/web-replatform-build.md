# web-replatform 施工包

> 状态：build-spec（执行层）；上游讨论稿 [web-replatform.md](web-replatform.md)
> 用法：给执行者（AI 辅助开发）逐包施工。每包 = 内容 + 规格来源 + 验收；一包一 commit（commit message 带 P0-x / P1-x 编号）；验收不过不进下一包；包外想法一律记 backlog 不动手。
> 勘误：断流恢复 ADR 为 **ADR-016**（讨论稿原引 ADR-015 系笔误，已同步修正）。

---

## 0. 前置锁定与总则

- **框架**：React + TS + Vite（讨论稿待决 1 的默认值落死）。换框架的窗口只到 P0-0 结束，之后不再讨论。
- **执行位置**：按讨论稿第 9 节流程开 worktree（topic = `web-replatform`）。PoC 代码不丢弃——P0 直接长成 P1 的生产代码（worker/、llm 适配器、存储层都在 PoC 骨架上续写），不做一次性 throwaway。
- **i18n 纪律**：UI 文案从第一包起走 i18n 函数（中文先行），避免 retrofit；讨论稿 Out 表「i18n 基建预留」的落地动作。
- **规格引用纪律**：实现前先读对应 1.x 文件（下表），不凭记忆重述规格。

### 1.x 资产对照表（真实路径；1.x 仓 = /Users/yuweikang/dev/ykcode/thktree-project/ThkTree）

| 用途 | 路径 |
|------|------|
| 设计 token 机翻源 | `docs/_shared/design-tokens.yaml`（比读 Dart 顺；`lib/ui/core/theme/app_colors.dart` 交叉校验） |
| 设计系统（四层材质） | `docs/_shared/design-system.md` |
| 风格对照基准 | `docs/modules/*/visual` + `docs/_shared/design-audit` |
| 布局参考（桌面重排用） | `docs/_shared/page-layout-rules.md`、`docs/_shared/breakpoint-table.md` |
| 导出/导入格式 | `docs/_shared/storage-format.md`、`docs/_shared/导出导入方案.md` |
| 断流语义 | `docs/decisions/ADR-016-*`（disk-first 自动重发 30s 边界）、`ADR-029-*`（interrupted 状态机） |
| 存储分层 / 单写者 / 写入顺序 | ADR-004、ADR-005、ADR-014 |
| SSE 约束 | ADR-006（事件顺序/心跳）、ADR-021（thinking_delta 解析） |
| provider 适配 | ADR-019/020（DeepSeek 走 Anthropic 兼容协议）、ADR-022（能力声明/深度思考开关）、ADR-026（模型解析优先级） |
| FTS 思路 | ADR-009（SQLite FTS5 BM25） |
| MVP 功能规格 | `docs/modules/{chat,llm,themes,notes,settings}/specs` |
| 结论卡/汇合优先级 | `docs/PRODUCT-DIRECTION.md` 第 4 节 |

---

## P0 技术验证（3~5 天，四包）

P0-0 先行；P0-1/2/3 可并行。

### P0-0 monorepo 骨架（0.5 天）

- 内容：pnpm workspace；`packages/{core,llm,ui}` + `apps/web`（Vite + React + TS）；tsconfig / eslint / prettier 最小配置；README 写明 2.x local-first 故事 + 1.x 冻结声明（讨论稿待决 4 的落地动作）。
- 验收：三包互相 import 编译通过；`pnpm dev` 出空白页；README 冻结声明就位。

### P0-1 PoC①：proxy 流式全链路（1 天）

- 内容：
  - Cloudflare Worker 无状态转发：headers 透传、SSE 不缓冲。**必须做 Origin 白名单校验**——前端开源意味着 Worker URL 必然公开可读，无校验就是公共代理（滥用风险）；防滥用方案在此定稿。
  - `packages/llm` 适配器雏形：OpenAI-compatible / Anthropic / Gemini 三族；CORS 允许者直连，其余走 proxy；Anthropic 兼容自定义端点（DeepSeek 类，ADR-019/020）可配置。
- 验收：Gemini、Anthropic 直连 + OpenAI-compatible 走 proxy，三者流式逐 chunk 到 UI；`wrangler tail` 确认零落盘零日志；Key 仅存浏览器本地（对齐 1.x secure_storage 的安全语义，ADR-006）。
- 产出：`worker/` 目录 + `packages/llm` 骨架。

### P0-2 PoC②：OPFS / FTS（1 天）

- 内容：
  - OPFS：Markdown append + 图片二进制写读（1/5/20MB 样本）；`storage.persist()` 申请；`storage.estimate()` 用量展示。
  - FTS 判定：sqlite-wasm FTS5 中文分词（unicode61 不切 CJK 词，试 trigram）。**判定不达标即定 MiniSearch，不再摇摆**——个人规模内存检索够用（ADR-009 的 BM25 思路可由其近似）。
- 验收：文本/图片写读往返一致；中文搜索 smoke（如搜「断流」命中）；FTS vs MiniSearch 的判定条件书面写死在 PoC 输出里。

### P0-3 PoC③：断流实测（1~2 天）

- 内容：disk-first 落盘节奏实测（300~500ms 批量 append 的真实开销）；场景矩阵——合盖休眠后唤醒（`visibilitychange` + 心跳时间差判定）、tab 后台 5/30 分钟、30 分钟长流存活、休眠中断流恢复。
- 语义对照：ADR-016（30s 边界自动重发）+ ADR-029（interrupted 状态机）。
- 验收：休眠唤醒后正确判定「流已中断」、已落盘内容完整展示、一键续答跑通；30 分钟长流无中断。

**P0 闸门：三项全过才进 P1。** 任一不过 → 讨论稿第 8 节风险表的降级方案，不许带病进 P1。

---

## P1 MVP（2~3 周，十包，串行为主）

> 每包验收默认含：对应 specs 已读、核心路径单测/手测记录、无包外功能。

| 包 | 内容 | 规格来源 | 验收 |
|----|------|---------|------|
| P1-0 styleguide | token → CSS variables、四层材质、核心组件（卡片/气泡/按钮/输入区/结论卡骨架）。**风格闸门** | design-tokens.yaml、design-system.md、modules/*/visual | 与 1.x 视觉对照过关；不过不动 app 壳 |
| P1-1 core 领域模型 | 树/主题/节点/分支数据结构 + Dexie schema + 单写者写入队列 | ADR-004/005/014、modules/themes specs | 单测：创建/导航/分支/合并语义 |
| P1-2 流式聊天 | provider 配置 UI、SSE、Markdown/LaTeX 渲染、disk-first 落盘 | ADR-006/016/021/022、modules/chat+llm specs | 三 provider 族各一条流跑通；杀进程重启后消息完整 |
| P1-3 分支交互 | 从消息/选文分支、树导航 | modules/chat specs | 分支 → 导航 → 回主问题全链路手测 |
| P1-4 图片 | 摄取（粘贴/拖拽/选文件 → 压缩 → 哈希命名入 OPFS）、相对路径渲染、vision base64 | 讨论稿第 4 节图片条 | 粘贴截图全链路；刷新/断网后图片仍显示 |
| P1-5 结论卡 | AI 起草 + 三字段确认 | PRODUCT-DIRECTION 4.1、modules/chat specs | 起草 → 确认 → 存卡闭环 |
| P1-6 分支汇合 | 回到主问题：汇集各分支已确认结论，指出冲突与缺口 | PRODUCT-DIRECTION 4.2 | 双分支冲突用例跑通 |
| P1-7 笔记 | 极简 Markdown 编辑 | modules/notes specs | 编辑/保存/重开内容一致 |
| P1-8 zip 导出 | Markdown + assets 目录；格式向 1.x 靠（为 Phase 3 导入铺路） | storage-format.md、导出导入方案.md | 导出 → 结构抽查对齐 1.x 格式 |
| P1-9 分享 HTML | 单文件自包含只读；图片导出时再压一轮后 base64 内联 | 讨论稿第 6 节 | 断网打开分享文件完整可用 |
| P1-10 dogfood | 作者自用 2 周。**P1 闸门** | — | 「愿不愿把下一个问题放进来」 |

- 可并行：P1-0（styleguide）与 P1-1（core）互不依赖；其余串行。
- P1-0 与 P1-2 之间的依赖：app 壳在 styleguide 过关后才动手，但 P1-2 的 llm/存储逻辑可在 P0 骨架上先行。

---

## 部署与收尾（P1-10 之后）

- Cloudflare Pages（web 壳）+ Worker 绑定上线；域名在 Phase 2 开工前定（讨论稿待决 2）——P1 全程可用 `wrangler dev` / `pages dev` 本地跑，不阻塞。
- Phase 2（公开分享页 R2）与 Phase 3（扩展壳）不在本施工包范围；对应闸门过了再展开。
