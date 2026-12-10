# web-replatform — ThkTree Web 重平台化方案

> 状态：paused——短期重点已切至[面试 demo](web-demo-interview.md)；本方案为长期路线，架构决策（monorepo/core/ui、mock→真 provider 管线）继续有效，施工包待 demo 验收后恢复推进
> 更新：2026-12-09
> 本文是讨论稿，不改变 [PRODUCT-DIRECTION.md](../PRODUCT-DIRECTION.md) 的判断结论；批准后按流程追加 ADR 并登记模块。

---

## 1. 背景与动机

1.x（Flutter，iOS/Android）面临的三个事实，按用户诉求排序：

1. **被看见（分发）**：应用商店的安装摩擦 + 独立开发者无营销渠道，App 没有人用。URL 形态的尝试成本接近零，可分享、可被搜索引擎收录。
2. **加功能容易（迭代）**：TS + AI 辅助是更顺的栈；Web push 即上线，无发版审核。
3. **不断流（体验）**：移动 OS 生命周期（iOS 后台 30 秒挂起杀流、Android 靠前台服务硬保活）让流式中断成为日常要处理的麻烦（ADR-016/029 整套是补救）。PC 前台形态从架构上绕开这一层。

**结论：卡住 ThkTree 的不是技术，是分发。产品长在 URL 上，先解决「被看见」。**

## 2. 决策摘要

| 维度 | 决策 |
|------|------|
| 重写方式 | TS 重新实现，**不移植 Dart 代码**；规格与设计资产平移 |
| 产品形态 | URL 优先（Web/PWA，桌面布局）；Chrome 扩展后置为增强壳 |
| 一套代码 | monorepo：core 包 + web 壳 + 扩展壳 |
| CORS | 无状态转发 Worker；Key 不出浏览器 |
| 断流 | disk-first + chunk 级落盘 + 唤醒检测 + 自动续答（ADR-016 语义平移） |
| 图片 | 存 OPFS，零服务端（哈希去重 + 摄取压缩） |
| 界面风格 | 视觉语言全继承（token/四层材质/组件形态）；布局按桌面重排，不做像素 parity |
| MVP 范围 | 核心研究闭环 + 可分享导出；搜索/wiki/Lab 等全部后置 |
| 1.x 处置 | 冻结，只修致命 bug |
| 分发策略 | 内容即分发：带来源的决策笔记 → 可公开分享页 |

## 3. 形态决策：URL 优先、扩展后置

三种形态的「被看见成本」对比：

| 形态 | 陌生人尝试成本 | 迭代成本 |
|------|--------------|---------|
| App（现状） | 商店搜索 → 下载 → 安装 → 信任，逐级流失 | 发版审核 |
| Chrome 扩展 | 商店 → 权限警告 → 安装，仍是「装」 | 审核较轻但仍有时延 |
| **URL（Web/PWA）** | **点开链接就用；可发社区、可被收录** | push 即上线，零审核 |

扩展的真实位置：**给已有深度用户的增强壳**（免 CORS、免部署依赖），不是获客手段。先 URL 后扩展，顺序不可反。

相对扩展优先方案的额外简化：自定义端点不再需要 `host_permissions` 抉择——任何 https 端点统一走 proxy，授权策略问题自动消失。

## 4. 总体架构

```
monorepo
  packages/core        # 领域模型 + 业务逻辑（树/分支/结论卡/合并/笔记）
  packages/llm         # provider 适配层：SSE 流式、协议差异、能力声明
  packages/ui          # 设计系统组件（Warm Paper token → CSS variables）
  apps/web             # PWA 主壳（Vite，桌面优先响应式）
  apps/extension       # 扩展壳（WXT，Phase 3，复用 core/ui/llm）

外部依赖
  Cloudflare Pages     # 静态托管（web 壳）
  Cloudflare Worker    # 无状态 LLM 转发层
  R2（Phase 2）        # 用户显式公开的分享页存储
```

- **数据层**：IndexedDB（元数据，Dexie）+ OPFS（Markdown 正文 + 图片）。sqlite-wasm + FTS5 是否可用为 Phase 0 验证项；不可用则 fallback MiniSearch（个人规模的全文本检索客户端方案够用）。
- **图片存储（「没有服务器」不等于没地方放）**：浏览器就是存储，全走 OPFS——按树建 assets 目录，文件名取内容哈希去重；摄取统一压一轮（长边 ≤1600px、转 WebP）；粘贴 / 拖拽 / 选文件三个入口；Markdown 引用相对路径，渲染时转 blob URL；发给 LLM 时 base64 内联进请求（provider 不代存，ThkTree 侧无任何上传）。配额：申请 `navigator.storage.persist()` 防清理（拒了也不怕，zip 导出兜底），设置页展示 `storage.estimate()` 用量。
- **LLM 层**：fetch + ReadableStream 解析 SSE；provider 适配器分 OpenAI-compatible / Anthropic / Gemini 三族；CORS 允许的 provider（Gemini、Anthropic）直连，其余走 proxy。
- **Proxy**：Cloudflare Worker，几十行，只转发不落盘、无账号、无日志。API Key 仅存浏览器本地。README「local-first、无 ThkTree 服务器」的故事保住——proxy 是哑管道。这也落进 README 预告过的「2.x 加 server side，但不是传统 web-dev 模式」。
- **设计系统（风格继承与功能继承同级别，是硬要求）**：继承的是视觉语言，不是移动端布局——token（`app_colors.dart` → CSS variables）、Warm Paper 四层材质（纸/卡/玻/光，照搬 `design-system.md`）、组件形态与动效性格全平移；布局按桌面优先响应式重排，不做像素 parity。落地顺序：`packages/ui` 先交 styleguide 页（token + 卡片 / 结论卡 / 气泡 / 按钮等核心组件），对照 1.x 截图核对过关，才开始 app 壳。

## 5. 断流对策（核心关切）

断流来源在「移动 1.x」与「Web/PC」下的对照：

| 断流源 | 移动 1.x | Web/PC 新架构 |
|--------|---------|--------------|
| OS 后台回收 | 主要来源（iOS 30s / Android 前台服务） | 消除（前台应用无生命周期回收） |
| 弱网/蜂窝切换 | 高频 | PC 网络低频 |
| Tab 被丢弃/关闭 | 无对应 | 建议 PWA 安装为窗口模式（独立窗口，无 tab 丢弃问题）；未安装时流在页面内，Memory Saver 极少丢弃活跃流式 tab |
| 系统休眠/合盖 | 锁屏≈进后台 | 新增来源，任何架构躲不掉 → 靠唤醒检测兜底 |
| SW/浏览器长流强杀 | 无 | Phase 0 实测项；流跑在页面内 + disk-first 兜底 |

**架构原则（ADR-016 语义平移，不是重新发明）：**

1. **disk-first**：流式 chunk 即时持久化（300~500ms 批量 append），断线最多丢几百毫秒尾巴
2. **唤醒检测**：`visibilitychange` + 心跳时间差判断「机器睡过」，醒来提示「流已中断」+ 一键续答（自动重发）
3. **永不静默丢失**：要么完整、要么明确告知中断并提供恢复，绝无「答案悄悄没了」
4. 最后兜底 = 1.x 在 iOS 上踩出来的自动重发语义，按 ADR-016 规格重实现

## 6. MVP 范围（白纸黑字，防膨胀）

**In（全部）：**

1. 主题/树/节点：创建、导航、分支（含从消息/选文分支）
2. 流式聊天：provider 配置、SSE、Markdown/LaTeX 渲染、图片上传（OPFS 本地存，见第 4 节）
3. 结论卡：AI 起草 + 用户确认（结论/依据/未决问题三字段）——PRODUCT-DIRECTION 4.1
4. 分支回到主问题：汇集各分支已确认结论，指出冲突与缺口——PRODUCT-DIRECTION 4.2
5. 极简笔记：本地 Markdown 编辑
6. 导出 zip（Markdown source of truth 兜底，从第一天就有；图片随 assets 目录一并入 zip）
7. 分享导出：单文件自包含只读 HTML（零后端；图片导出时再压一轮后 base64 内联）

**Out（明示去向）：**

| 不做 | 去向 |
|------|------|
| 全文搜索（FTS） | backlog（树导航在小规模够用） |
| Wiki 全书 / doc split / Lab / pin / clips | backlog |
| 自动备份 | backlog（导出 zip 先顶） |
| 1.x 数据导入 | Phase 3+（先保证导出格式兼容） |
| 同题多答（同题并行发多模型、面板对比） | backlog·P1.5 候选（数据模型现成：N 兄弟分支 + 对比视图，喂给汇合/结论卡） |
| Prompt Builder（AI 结构化起题） | backlog（竞品 KnowTree 验证的需求，轻量） |
| Knowledge Map 整树图可视化 | backlog（营销价值大成本大；分享页静态缩略图可轻做） |
| 联网搜索 | backlog（便宜接法：Perplexity-compatible 作为第四 provider 族，参 ADR-019 思路） |
| 扩展壳 | Phase 3 |
| 公开托管分享页 | Phase 2 |
| 英文国际化 | MVP 中文先行，i18n 基建预留 |

## 7. 阶段计划与止损点

| 阶段 | 内容 | 时长（AI 辅助量级） | 闸门 |
|------|------|------------------|------|
| Phase 0 技术验证 | 三个 PoC：① proxy 转发流式全链路 ② OPFS（文本 + 图片二进制）/ sqlite-wasm（FTS5）读写 ③ 断流实测（休眠唤醒、tab 切换、长流存活） | 3~5 天 | **三项全过才进 Phase 1**；不过则降级方案（见风险表） |
| Phase 1 MVP | 第 6 节 In 清单 | 2~3 周 | **作者自用（dogfood）2 周**：自己愿不愿意把下一个问题放进来 |
| Phase 2 外部验证 | 公开托管分享页（Worker + R2，仅存用户显式公开的内容）；按 PRODUCT-DIRECTION 第 6 节找 5~10 位目标用户验证 | 1~2 周 | 「愿意把下一个问题放进 ThkTree」；差异不明显 → 收缩或转向 |
| Phase 3 扩展壳 | WXT 复用 core/ui/llm；1.x 数据导入 | 按需 | Phase 2 通过后才投入 |

**每个闸门不过 → 停或收缩，不加注。最坏结局是回到 1.x 继续用，沉没成本以周计。**

## 8. 风险与对策

| 风险 | 概率 | 对策 |
|------|------|------|
| 范围膨胀成 parity 重写（单人项目最高频死法） | 高 | 第 6 节白纸黑字；新想法一律记 backlog 不动手 |
| 新定位验证失败 | 中 | 这正是 Phase 2 要测的，换任何技术路线该风险都存在；止损以周计 |
| 双栈精力分散 | 中 | 1.x 冻结声明写进 README |
| 浏览器长流被杀（比扩展 SW 温和，但存在） | 低~中 | Phase 0 实测；disk-first + 续答兜底使其「罕见且可恢复」 |
| sqlite-wasm 不含 FTS5 | 低 | MiniSearch fallback，个人规模无感 |
| 分享页滥用/隐私 | 低 | 仅显式公开；只读静态内容；不含 Key |

## 9. 与既有资产的关系

**仓库与本地路径**（克隆以远端 URL 为准；本机路径仅供开发参考）：

| 仓库 | 远端（克隆用） | 本机路径 |
|------|--------------|---------|
| thktree-web（2.x 主仓库，本方案落地仓） | https://github.com/Ykworm/thktree-web.git | /Users/yuweikang/dev/ykcode/thktree-web |
| ThkTree 1.x（Flutter 移动版，规格/设计/ADR 资产仓） | https://github.com/Ykworm/thktree.git（镜像：https://gitee.com/ykfork/thktree.git） | /Users/yuweikang/dev/ykcode/thktree-project/ThkTree |

- **规格即资产**：`docs/modules/*/specs` + ADR 作为 TS 版的 PRD 直接重实现——ADR-006（SSE 事件顺序/心跳约束）、ADR-016（断流恢复语义）、ADR-004（存储分层思想）、ADR-005（单写者语义）、ADR-014（disk-first 写入顺序）、ADR-029（interrupted 语义）、ADR-019/020/021/022（Anthropic 兼容协议 / thinking_delta / 能力声明）、ADR-009（FTS5 搜索思路）平移
- **设计资产**：`docs/_shared/design-tokens.yaml` + `app_colors.dart` → CSS variables；`design-system.md` 四层材质照搬；`modules/*/visual` 作为 styleguide 验收对照；`storage-format.md` / `导出导入方案.md` 为导出格式规格
- **数据格式**：沿用「Markdown 为 source of truth」；导出格式向 1.x zip 靠拢，为 Phase 3 导入铺路
- **流程**（批准后执行）：DECISIONS.md 追加 ADR（重平台化决策）→ `docs/modules/README.md` 登记新模块 → 开 worktree（topic = `web-replatform`，与本文件同名）
- **PRODUCT-DIRECTION 关系**：不改判断结论；MVP 的第 3、4 项直接服务其优先级第 1、2 项

## 10. 待决事项

1. **前端框架**：建议 React（生态成熟、AI 辅助代码量大、WXT/Vite 模板齐全）；可换 Vue/Svelte，core 设计需保持框架无关
2. **托管**：建议 Cloudflare Pages + Workers（免费额度足够 MVP）；域名待定
3. **topic 名确认**：`web-replatform`（讨论稿 / worktree / 分支三处同名）
4. **1.x 冻结声明**：README 补充「1.x 维护模式」说明，是否同意
5. **施工包**：已按待决 1/4 的默认值展开为 [web-replatform-build.md](web-replatform-build.md)（React 落死、冻结声明随 P0-0 落地）；异议须在 P0-0 开工前提出
6. **免 Key 冷启动**：竞品 knowtree.chat 以「No API keys」为核心卖点，直击本方案「URL 即用」被 BYO-key 漏掉的洞；与零服务器/local-first 故事冲突，须在 Phase 2（外部验证）前定案——Gemini 等免费档引导 / 限量试用额度 / 接受「自带钥匙的本地工具」定位差异，三选一

## 11. 讨论脉络（备查）

2026-12-09 会话：断流痛点 → Chrome 扩展路线（绕 CORS）→ 明确「TS 重写、只延续产品形态」→ 核心诉求浮出为分发（App 没人用/要被看见/加功能容易）→ 修正为 URL 优先、扩展后置 → 本方案。关键转折：扩展是给已有用户的，不是获客手段；带来源的决策笔记天然可公开分享，构成「内容即分发」闭环。同日续议：风格继承升级为硬要求（视觉语言全继承、桌面重排不做像素 parity，styleguide 先行）；图片定案存 OPFS、零服务端（哈希去重 + 摄取压缩 + 导出随行）。施工包展开时勘误：断流恢复实为 ADR-016（原引 ADR-015 系笔误）；资产清单补充 design-tokens.yaml / storage-format.md / 导出导入方案.md / modules/*/visual。同日竞调 knowtree.chat（分支式 AI 对话直接同类品）：它赌「对比」（同题多模型并行/地图可视化/托管免 Key），ThkTree 赌「综合」（结论卡/汇合/本地优先）——护城河不同层；竞品能力四项记 backlog、一项升待决 6。
