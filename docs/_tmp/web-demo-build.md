# web-demo 施工包

> 状态：build-spec（执行层）；上游 [web-demo-interview.md](web-demo-interview.md)
> 密度说明：demo 级——保留「一包一验收 + 规格来源」纪律（这是面试叙事的素材），砍掉 commit 编号/ADR 登记等流程件（恢复 2.x 施工时再上）。
> 总则：① 剧本回放引擎复用真实 SSE 管线（chunk → 渲染 → 缓冲），接真 provider 只换数据源；② core 只实现 demo 需要的子集；③ 中文硬编码，不做 i18n。

## 1.x 规格引用（实现前先读，路径 = 1.x 仓 /Users/yuweikang/dev/ykcode/thktree-project/ThkTree）

| 用途 | 路径 |
|------|------|
| tokens 机翻源 | `docs/_shared/design-tokens.yaml` |
| 四层材质/风格 | `docs/_shared/design-system.md` |
| 视觉对照 | `docs/modules/chat/visual`、`docs/modules/themes/visual` |
| 分支/聊天交互 | `docs/modules/chat/specs`（分支、选文分支、消息动作） |
| 树导航 | `docs/modules/themes/specs`（面包屑/主线/分支结构） |
| 结论卡三字段 | `docs/PRODUCT-DIRECTION.md` 4.1 |
| 汇合冲突/缺口 | `docs/PRODUCT-DIRECTION.md` 4.2 |
| 流式/中断语义（demo 只做可中断） | ADR-016 |

## 包清单

### D1-2-a 脚手架 + 视觉基座（1 天）
- monorepo：pnpm workspace，`packages/{core,ui}` + `apps/web`（Vite + React + TS）
- `design-tokens.yaml` → CSS variables；Warm Paper 四层材质类；Cupertino 风格按钮/输入（ADR-003）
- 手机壳布局：max-width 430px 居中 + 安全区，桌面浏览器显示为手机预览
- **验收**：空页面在桌面/手机浏览器都呈现手机壳；token 色板与 1.x visual 对照无违和

### D1-2-b mock 流式引擎 + 聊天页骨架（1 天）
- 剧本数据结构：树 = 节点序列（角色/内容/回放节奏），分支点显式声明
- 回放引擎：chars/tick 节奏吐 chunk → 与真实 SSE 同一渲染管线 → 可中断（点停即停）
- 聊天页：消息流 + 输入区 + Markdown 渲染（标题/列表/代码块够用，LaTeX 后置）
- **验收**：剧本第一棵树前 3 轮流式跑通；中断后已渲染内容不丢

### D3-4-a 消息分支 + 选文分支（1 天）
- 消息动作：长按/悬停出「分支」→ 以该消息为父生成子分支，切换到新分支继续对话
- 选文分支：划选 AI 回复片段 → 以片段为引分支（剧本里预置该分支的回放）
- **验收**：对话 → 分支 → 新分支流式 → 切回主线，全链路走通

### D3-4-b 树导航（1 天）
- 面包屑 + 返回主线 + 分支结构视图（mobile 形态参照 themes specs）
- **验收**：三棵以上分支时可任意跳转，当前位置始终可见

### D5-6-a 结论卡 + 汇合（1 天）
- 结论卡：AI 起草 → 结论/依据/未决三字段可编辑确认（PD 4.1）
- 汇合视图：各分支已确认结论并列，标出冲突与缺口（PD 4.2）
- **验收**：主打树走到汇合，冲突点被标出

### D5-6-b 剧本内容填充（1 天，与 D5-6-a 可并行）
- 主打树：「本地优先 vs 云同步」（待决可换），2~3 轮主线 + 两对立分支各 2~3 轮 + 各自结论卡 + 汇合 + 最终结论
- 备用树 1~2 棵（短，导航展示用）
- **验收**：陌生观众按「开始 → 分支 → 汇合」路径 3 分钟看懂产品哲学

### D7 视觉校对 + PWA 壳（0.5 天）
- 对照 chat/themes visual + 用户 1.x 真机截图逐屏校对
- PWA 壳：manifest + 图标 + standalone（无 SW）
- **验收**：用户肉眼「跟 App 一样」；手机添加到主屏全屏打开正常

### D8 部署 + 截图 + 面试文档（1 天）
- 静态托管（GitHub Pages / CF Pages）；定向截图；`interview-doc.md` 按 demo 方案第 7 节结构成稿
- **验收**：面试官视角走完全流程；文档含截图与工作流叙事

## 后置（明确不做，防膨胀）
provider 配置 / 图片 / 笔记 / 搜索 / 导出 / 断流恢复 / i18n / Service Worker / 真 Key 通道（devtools 可配，不进 UI）

> 注：笔记一项后被 D6 增补捡回（见下），其余仍 Out。

---

## D6 范围增补（已完成，用户要求「功能太少了」后的扩充）

| 项 | 内容 | 状态 |
|----|------|------|
| 体验死点修复 | 来源跳转改跳分叉消息（原为自跳）；树徽标优先级（已确认 > 待分支）；滚动贴底改 useLayoutEffect（原被布局调整覆盖） | ✅ |
| 选文分支全覆盖 | 任何 AI 消息可划选分支；无专用选项走 `selectionFallbackTurns` 兜底剧本 | ✅ |
| 对话真实感 | `replyFor()` 关键词路由应答（分支/结论/汇合/主题/笔记/设置/图片） | ✅ |
| 消息菜单 | 右键（桌面）/ 长按 500ms（移动）→ 复制 + 分支；复制带 toast 反馈 | ✅ |
| 主题列表 + 新建 | themes tab 根屏；TREES 注册表模板（含新增「事件溯源」树）；`loadTree()` 切换即重开（demo 无持久化） | ✅ |
| 底部 tab 栏 | 主题 / 笔记 / 设置；`selectTab` 同 tab 回根、异 tab 回落点；thk-glass 叠层 | ✅ |
| 笔记 | localStorage 持久化，列表 + Markdown 编辑/预览 + Editorial 空态 | ✅ |
| 设置 + 深色模式 | 外观浅/深真实切换（slate dark tokens + 启动防闪白）；模型区为 Demo 占位信息行；关于 | ✅ |
| 面包屑对齐 1.x | 主题(→列表) / 主题名(→树) / 祖先 / 当前 四段结构 | ✅ |

**仍 Out（未变）**：图片、导出 zip/分享 HTML、真实 provider 配置、搜索、断流恢复、i18n。

**给完善方的环境备注**：IAB 内嵌面板在窗口遮挡时 rAF/合成器会挂起（截图出旧帧、CUA 坐标点击失灵）——验证请用 DOM 状态读取 + 原生 `el.click()`；正常浏览器标签无此问题。

---

## D7 增补：PIN + Clips + 字形修复（已完成）

| 项 | 内容 | 规格来源 |
|----|------|---------|
| 碎片库 Clips | 选区浮钮「存入」→ localStorage（clips/v1 契约、trim 去重刷新 putAt、LIFO、上限 18 静默淘汰）→ composer 抽屉按钮取出（点条目插入光标处、保持打开、长按预览大卡、管理页删除/清空两步确认） | `chat/specs/clips-drawer.md`（demo 适配：存储 localStorage、管理在 sheet 内切模式而非独立页） |
| 主题置顶 PIN | 长按/右键卡片 → Action Sheet → 置顶/取消；pinned DESC 排序；金色图钉徽标；跨刷新 localStorage 持久化（web 层订阅镜像，core 只管状态） | `themes/specs/theme-list-improvements-v3.md`（仅置顶项；重命名/删除未做） |
| 字形对齐修复 | `⑂`(U+2442)、`⊞`(U+229E)、`➤` 不在系统正文字体，fallback 渲染基线错位——全部换 inline SVG（分支/图层/发送箭头）；剧本文案同步去字形 | 用户反馈「字体没对齐」；tab 标签几何实测本就对齐（spanTop 均 810） |

**仍 Out（未变）**：图片、导出 zip/分享 HTML、真实 provider 配置、搜索、断流恢复、i18n、主题重命名/删除。

### D7.1 可用性修复（用户实测反馈「选中分支/pin 没做、输入框没对齐」）

| 问题 | 根因 | 修复 |
|------|------|------|
| 选中分支/存入不出现 | ① mouseup 只监听 chat 列表——**在列表外松手（拖到输入框上方）检测不到**；② 选区贴近顶部时浮钮被推出视口 | ① document 级 mouseup/touchend 监听（ref 转发避免闭包过期）；② 选区 top<132px 时按钮改放选区下方（`.sel-actions.below`） |
| pin 找不到入口 | 只有右键/长按隐藏手势 | 卡片右上角**常显图钉开关**（置顶后金色 + meta「已置顶」）；另补鼠标按住 550ms 触发 Action Sheet（桌面无触摸） |
| 输入框文字偏低 ~5px | `align-items: flex-end` + textarea UA padding：textarea(21px) 与按钮(34px) 底对齐 → 文字中心低 6.5px | `align-items: center` + `textarea padding:0` + 按钮 `align-self: flex-end`（多行时仍贴底）。实测 textarea/send 中心 delta=0px |

### D7.2 消息 Pin 对照栏（用户勘误：「pin」指的不是主题置顶）

勘误：1.x 有两个 pin——主题置顶（D7 已做）与**消息 Pin 对照栏**（`lib/data/services/pin_storage.dart` + `ShellPinEdgeHandle`），用户要的是后者。clips 与它同属消息层所以被一起问到。

| 项 | 内容（对齐 1.x 源码/l10n） |
|----|---------------------------|
| 入口 | 消息动作行 + 长按/右键菜单的 `Pin`/`Unpin` 按钮（带斜线图标区分状态） |
| 对照栏 | **右缘把手常驻 shell 层**（计数徽标）→ 拉出「已 Pin」抽屉（宽 80%、右侧滑入） |
| 卡片动作 | **来源**（跳回原消息，来源失效时 toast 兜底）/ **存入笔记**（回查完整消息正文写入 noteStore）/ **移除** |
| 规则 | 上限 5 条满员拦截不淘汰（toast「最多 Pin 5 条…」）、同 msgId 去重、按 treeId 隔离（切主题不串）、localStorage `pins/v1` |
| 文案 | 直接用 1.x l10n：「已 Pin，从屏幕右缘拉出查看」「已取消 Pin」「已加入笔记」「已 Pin」 |
| 重构 | 笔记存储从 NotesScreen 抽为订阅式 `noteStore`（`src/notes.ts`），供存入笔记复用 |

**demo 偏差**：1.x Pin 还支持 kind=note（笔记也能 Pin），demo 只做消息 Pin；消息 Pin 仅挂在 AI 消息（用户气泡无动作行）。

### D7.3 分支开新页 + Pin 卡片面板复刻（用户第二轮勘误）

| 项 | 1.x 依据 | 实现 |
|----|---------|------|
| 分支 = push 新页 | `showBranchFlow` 末尾 `context.push('/themes/.../nodes/...')` | 分支方向加 `navDir`（push/pop/fade）；`branchFrom` → push、新增 `popBranch()`（有父分支则弹栈，否则去主题树）、树/面包屑跳转 = fade；ChatScreen 根节点 `key={branch.id}` + `nav-push/nav-pop` 动画（280ms/240ms，iOS 曲线）；返回键行为改为 pop 回上一个聊天页 |
| Pin 面板卡片式 | `pin_peek_panel.dart` 逐参复刻 | 全屏 scrim（scrim token）+ 居上大卡（92% 宽 / top8 / radius20 / pageBg / elevationShadow 0 8 24）+ 标题「已 Pin」17w600 + 页码圆点（6px，accent/textQuaternary）+ **横滑 PageView 一页一卡**（scroll-snap，圆点联动）+ 底部 44 黑 65% 圆关闭键压 tab bar + 整层右滑入 280ms easeOutCubic |
| Pin 卡内部 | `_PinCard` | 来源行（chat 图标14 + 「主题 · 分支」13px textSecondary 省略）+ 全文可滚动预览（surface/radius14/hair/15px·1.5，markdown 渲染，缺失时 excerpt+「内容不存在」）+ 动作行 spaceEvenly（来源 accent / 存入笔记 accent / 移除 destructive，图标18+标签12） |
| 把手 | `PinEdgeHandle` | 26×100、accentLight、左圆角13、accent 30% 描边（color-mix）、elevationShadow 左投影、图钉13+计数12 accent、**仅 pins>0 显示**、默认 top=屏高1/4−50；拖动定位未做（demo 简化） |

验证：push `nav-push`→标题/面包屑变、返回 `nav-pop` 回主问题（非主题树）✓；把手 26×100/#EDF2F8 ✓；面板 359px 宽（92%）/radius20 ✓；2 页圆点随滚动联动 ✓；删空自动关 ✓。

### D7.4 Clips 抽屉样式对齐 1.x 截图（用户第三轮勘误）

| 项 | 1.x 截图 | 修正 |
|----|---------|------|
| 头部 | 三段式 **Close（accent 蓝）｜ Clips（17w600 居中）｜ Manage（accent 蓝）**，全英文标签 | 原为居中「碎片」+右上「管理」→ 重做三段头；Manage/Done 切换 |
| 列表 | **通栏纯文本行**（17px）+ **发丝分割线**（0.5 hair 拉满 sheet 边缘），无底色块 | 原为灰底圆角块 → `.clip-row` 通栏 + `border-bottom: divider` + 列表负 margin 出血 |
| 遮罩 | 截图中 sheet 上方**无压暗** | `.clips-scrim` 改透明（仅拦截点外关闭） |
| 行高 | 宽松（约 18px 纵向内边距） | padding 18px 0；长文本 2 行截断（spec 3.4） |

交互复测：点行插入（input=AG-UI、抽屉保持开）✓ → Manage（Done + 6 删除键 + 清空全部）✓ → 删除（行 6→5、localStorage 同步）✓ → Close 关闭 ✓。

### D7.5 Pin 面板对照参考图修正（用户第四轮）

| 参考图 | 修正 |
|--------|------|
| 卡片不盖导航/面包屑 | 卡顶 `top:86px`（nav 48 + 面包屑 + 间隙），实测 cardTop130 > navBottom92 ✓ |
| 卡片外无压暗 | `.peek-scrim` 透明（与 Clips 一致的偏好），仅点外关闭 |
| 关闭键 = 深色圆 + **下箭头 ⌄**，位于 composer 上方 | `×`→chevron-down；`bottom:17%`（实测16%）；1.x 源码 AppIcons.close=xmark 与参考图冲突——以参考图为准 |
| 来源图标 ↪ | 直箭头 → subdirectoryArrowRight 曲线箭头 |
| **Pin 内容退化 bug**（截图暴露）：demo 消息不跨刷新持久，Pin 只存 excerpt → 刷新后源分支消失 → 裸文本 + 内容不存在 + 表格渲染失败 | Pin 创建时固化 `sourceLabel`（主题 · 分支）+ `body`（全文）；显示优先级：实时消息 > 固化 body > excerpt 纯文本渲染（旧数据兜底）；「来源」跳转失效时 toast 兜底 |

验证：savedFields{sourceLabel:true, body:true}、srcLine=「个人知识库：本地优先 vs 云同步 · 主问题」、无裸管道符、无「内容不存在」、markdown 表格/列表正常渲染 ✓。

### D7.6 Composer + Tab 栏对齐参考截图（用户第五轮）

按 `chat_composer.dart` + `router._buildTabBar` 源码逐元素重做：

| 元素 | 1.x 源码依据 | 实现 |
|------|------------|------|
| 胶囊结构 | 输入行 + 工具行同壳（`showTools`） | 两行白瓷大胶囊（radius26），壳阴影照 `_ComposerGlassShell`（textPrimary@4% blur24 spread-4 + @2% blur8 spread-2） |
| 「+」前缀 | `AppIcons.add` size22，attach 未启用 = **textQuaternary 灰** | 灰色 +（点击 toast 图片规划说明）；参考图即灰态 |
| 占位符 | fontSize16 / textQuaternary | 16px + textQuaternary；**行高必须整数 1.5**（1.4→22.4 会被 textarea 取整裁字，实测踩坑） |
| 碎片/发送圆钮 | `_CircleIconButton`：**无底色纯图标** size22，accent/禁用 textQuaternary；send 字形本身是 arrow_up_circle.fill | 碎片 = accent 线框盒图标无底；发送 = 实心圆+白箭头字形（26px）；流式换 stop.fill 方块 |
| 工具 chips | `_ToolChip`：激活 = accent@12% 底 + accent 字 w600 / 关闭 = textTertiary 13px，padding h10 v8 radius14 | 「联网搜索」（默认开，对齐参考图）/「深度思考」，状态 localStorage 持久，切换 toast「Demo 占位」 |
| 查看整棵树 | `_ViewTreeEntry`：accountTree icon18 accent 右对齐 | dots-ring SVG18 accent → `goTo('tree')`（真实功能） |
| Tab 栏 | `_TabItem`：图标25 + 标签10 + **激活 20×3 accent radius1.5 下划线**；active accent / inactive textTertiary | 下划线实测 rgb(74,122,181) 20×3 ✓；主题图标换 dots-ring（accountTree 同形）、笔记改 clipboard |
| Tab 集合 | 1.x = 搜索/主题/笔记/Lab | **demo 保持 主题/笔记/设置**（搜索未做、Lab 是死点、设置承载深色模式）——待用户定夺是否对齐四个 |

### D7.7 ··· 更多入口 + 三种分支创建方式 + 分支合并（用户第六轮）

**规格来源**：`chat_screen._showMoreActions`（网格五项）、`title_suggestion_screen` BranchMode 与 `showBranchModeSheet`、`themes/specs/merge-chat.md`（≤3 合并）。

| 能力 | 1.x 依据 | demo 实现与验证 |
|------|---------|----------------|
| **··· 更多菜单**（nav 右上） | GridAction 五项 + 色板 | 分支(accent) / 原始 Markdown(waveTeal) / 查看整棵树(accent) / 本次发言(waveOrange) / 合并 & 创建新 Chat(plum)——圆形淡底图标三列网格；wave 色补入 tokens ✓ |
| **选择创建方式**表单 | branchModeSheetTitle + 三选项 + 选区预览盒 + 取消/继续 | 总结后创建 / 使用原始上下文创建 / 空白分支；iOS 单选环；选区入口带预览（surface/border35%/13px）✓ |
| summarize（对话入口） | LLM 总结上下文 | 自动生成【对话总结】：主题/消息规模/最新进展从**真实消息**抽取（demo 摘要注明正式版走模型）；push「对话总结」分支 ✓ |
| summarize（选区入口） | 1.x：selectedText 直接使用忽略总结 | 前缀 + 选区剧本展开（原 fallback 剧本归位于此）✓ |
| raw | source 原文为首条 user、不自动回复 | 对话入口=原始上下文整体带过去；选区入口=前缀+选区为首条 user，**输入框直接可用**（composerLive ✓） |
| blank | 跳过 LLM/标题，`临时会话` | 空白分支，label 照 l10n ✓ |
| **合并 & 创建新 Chat** | merge-chat spec：≤3 chat、去重、autoTriggerReply=false | 勾选面板（hint 计数、超3禁选、当前徽标、标题输入默认合并分支）→ 同 msgId 去重合并（前缀克隆共享 id）→ push 新分支、历史即刻可用、输入框直接继续 ✓ 实测 2 选 →「合并分支」2 条 assistant 消息 |
| 本次发言 | myQuestions：我发出的消息 | sheet 列表（accent 圆点）→ 点按跳回原消息 ✓ |
| 原始 Markdown | chatMarkdown：整段对话 md 视图 | 全屏覆盖层：我/AI 分色卡片、markdown 渲染、关闭钮 ✓ |

**demo 偏差**：1.x 的合并入口在整棵树多选页 + Step2 挂载位置选择；demo 直接放 ··· 菜单、挂载固定为根下。消息级「研究方向」分支表单（剧本驱动）与「选择创建方式」并存——前者是 demo 的招牌交互，后者是 1.x 流程复刻。

### D7.8 composer 对照修正（用户第七轮）

| 问题 | 根因 | 修复（DOM 实测） |
|------|------|-----------------|
| 输入框里的灰横条 | **textarea UA 默认 `overflow:auto`** 撑出横向滚动条 | `overflow-x: hidden`（scrollWidth≤clientWidth ✓） |
| 发送键发灰 | 空输入走了 disabled 态；**1.x 空输入也保持 enabled**（`_send` 内部判空） | 移除 disabled，恒为 accent 实心圆 rgb(74,122,181) ✓ |
| 碎片图标像垃圾桶 | U 形开口 body + 宽盖 | 改 archivebox：圆角盖条 rect + 宽体 rect（2 rects ✓） |
| 「回到主问题」浮条 | 用户要求删除（参考 composer 上方无浮条） | 浮条移除；**结论汇合入口移入 ··· 菜单**（第6项，金色汇聚图标）——否则 PD 4.2 汇合成死路 ✓ 菜单实测6项 |
| 输入行间距 | 1.x 为 SizedBox(4) | gap 2→4 ✓ |

### D7.9 分支类型梳理 + 统一分支表单（用户第八轮勘误）

**1.x 分支入口全仓梳理（四个入口 × 三种方式）**：

| # | 入口 | 1.x 依据 | demo 状态 |
|---|------|---------|-----------|
| 1 | 选区菜单「分支」→ 选择创建方式（带选区预览） | `clips_context_menu` + `_branchFromSelection` | ✅（用户已认可「正常的菜单」） |
| 2 | ··· 更多 →「分支」→ 选择创建方式 | `_onCreateBranchFromMenu` | ✅ |
| 3 | **主题树节点右滑「分支」** | `SwipeableRow.onSwipeRight = swipeBranch`（theme_detail:936） | ⏳ 未做（树页手势） |
| 4 | 树节点菜单 → 分支 | `theme_detail._onCreateBranchFromMenu(node)` | ⏳ 未做（并入树页长按可选） |
| — | **气泡下「分支」按钮** | **1.x 没有**（demo 自创，且只挂剧本分叉点 → 不一致） | ✅ 修正见下 |
| 方式 | 总结后创建 / 使用原始上下文创建 / 空白分支 | `BranchMode` 三模式，全部入口统一走此表单 | ✅ |

**修正（用户反馈：选区分支菜单正常、气泡分支错误且不全）**：
- **所有 AI 消息常挂「分支」按钮**（不再只挂剧本分叉点）——实测 3 assistant / 3 按钮 ✓
- 点开统一进「**选择创建方式**」表单；带剧本分叉的消息在表单内多出「**研究方向**」分组（本地优先/云同步，默认选中第一条，保住 demo 主线剧情入口），下方「创建方式」三模式——实测 t2 表单 = 2 分组5 选项，继续 → push 剧本分支 ✓
- 非分叉消息 = 纯三模式（无分组标签，1.x 原样）✓；选区流程带预览不变 ✓
- 旧「从这条消息分支」自创 sheet 移除；右键菜单「分支」同步走统一表单

### D8 三层导航重构 + 主题/详情/Lab（用户第九轮，2026-12-10）

**问题**：启动直落 chat，缺「先选/建主题 → 主题详情（chat 树）→ chat」的 1.x 三层结构；tab 缺 Lab。

| 项 | 1.x 依据 | 实现与验证 |
|----|---------|-----------|
| **启动落主题列表** | Themes tab 根屏 | `buildState screen:'themes'`，不自动开演；进 chat 时剧本才首播（goToBranch 对未播节点 delay 自动 playNext）✓ |
| **主题列表页**（图一） | iOS 大标题 + 卡片 | 大标题「主题」+ 右上＋；卡片 = Y 分叉图标（色圈）+ 标题 + 「N 个会话·含汇合」+ chevron；置顶角标保留；＋= 新建主题（标题输入 → 详情空态）✓ 实测3 卡 |
| **3 主题 × 3 层** | ThemeEntity → 节点树 | `ThemeDef/TreeNodeDef`（core/script/themes.ts）：个人知识库（主线剧本+汇合）/ 订单系统技术栈（事件溯源剧本+汇合）/ AI 工具链（空）；每主题 L1 根 + L2×2 + L3×1 ✓ 详情页缩进 14/36/58 实测三层 |
| **主题详情页**（图二） | ThemeDetailScreen | NavBar 回主题列表 + ⋯（合并&创建新 Chat，1.x 树页入口）；**搜索节点标题**（命中 ∪ 祖先，实测「同步」→ 主问题+架构原则+同步方案对比）；**chat 树单卡分层行**（色环圆点+标签+消息数）；**＋新建会话**（→直接进新 chat，输入框可用）✓ |
| **tab 加 Lab（最右）** | 4 tab：…/Lab | 主题/笔记/设置/**Lab**（烧瓶图标）✓ |
| **Lab 页** | keywordRanking「分析」 | 选主题 →「分析」→ 前端关键词抽取（CJK 二元组+英文词频，`extractKeywords`），分析中/分析完成状态 + 排名 chips（实测 12 词：优先5/同步5/问题4…）；注明1.x 版走 LLM |
| 导航改线 | — | 面包屑 主题名→详情页；chat 返回/查看整棵树→详情页；`Screen 'tree'→'themeDetail'`（旧 TreeScreen 删除）；「回到主问题」仅 mergeScript 主题显示（防死点） |
| 持久化 | — | 自定义主题 localStorage（`thktree_custom_themes`，custom 标记）；置顶照旧 |

**数据结构变化**：`ThemeDef { id,title,colorIndex,nodes[],mergeScript?,selectionFallbackTurns?,custom? }`；节点 → 运行时 Branch（`${themeId}__${defId}` 稳定 id，Pin 可引用）；`openTheme` 同主题保留进度、换主题重建森林。

### D9 实验室按 1.x 结构重做 + chat 标题模型选择入口（用户第十轮）

**① Lab（源码结构推理复刻 `lab_placeholder_screen.dart`）**：原实现是单页分析工具，错；1.x 真实结构 = **冷银灰「实验场」首页（hero + 白色功能卡）→ 子实验页**：

| 项 | 1.x 依据 | 实现 |
|----|---------|------|
| 首页调性 | `_kLabCoolBg` 冷银灰（区别书房暖纸） | `--color-lab-cool-bg: #F2F4F7` 全屏底 ✓ 实测 rgb(242,244,247) |
| hero | 顶图 lab_bg_with_title.png | CSS 渐变 +「LAB」大字替代（无资源图） |
| 功能卡 ×3 | `_FeatureCard`：白卡 radius16 + 左4×44色条 + 图标井(accent10%) + 标题16w600/描述13 + chevron | 关键词排行榜（蓝#3B82F6）/ 输入总结（橙#F97316）/ 思维碰撞（紫#A855F7），文案照 l10n 原文 ✓ |
| 子实验页 | keyword_ranking / user_input_summary / thinking_collision 路由 | 关键词排行榜=真分析（原 Lab 内容归位，返回键回首页）；另两个=占位页（Demo 占位徽标 + 1.x 说明）——与 1.x「候选占位」状态一致 |

**② chat 标题下模型选择入口（用户截图 = `showModelSelectorSheet` 流程）**：

| 项 | 1.x 依据 | 实现 |
|----|---------|------|
| 副标题 | `_resolveModelSubtitle` →「modelId · Provider ∨」 | NavBar 支持 subtitle：实测 `deepseek-v4-flash · DeepSeek ∨` 在标题下方 ✓ |
| 点标题弹面板 | 点导航标题区 → showModelSelectorSheet（底部弹层） | `.nav-title-col` 点击 → 模型面板；**流式中禁用**（1.x isStreaming guard，toast 提示）✓ |
| 面板结构 | 固定高白卡贴底 + 搜索过滤 + Provider 分组 + 当前打勾 | 65% 高 sheet + 搜索框 + 5 组（DeepSeek/OpenAI/Anthropic/Gemini/Grok）6 模型 + ✓ 勾选 ✓ 实测选 Claude → 副标题变 `claude-opus-5 · Anthropic` |
| session 级模型 | chat 级 provider/model 存 session，未配走全局默认 | `Branch.model?`，未选 fallback `DEFAULT_MODEL`；`store.setModel` 写当前 chat |
| 模型清单 | — | `core/script/models.ts` 静态 DEMO_PROVIDERS（型号取自落地页/截图真实命名） |

### D10 整棵树页对齐（用户第十一轮「对齐」，1.x FullTreeScreen）

圆点环按钮（composer 工具行 / ···查看整棵树）从 themeDetail 改道到**独立整树页**（`Screen 'fullTree'`）：

| 1.x 能力 | 实现与验证 |
|---------|-----------|
| 进入定位当前 chat 节点（`_needsInitialScroll` + 高亮） | 挂载即 `scrollIntoView(active)` + `.active` 高亮；实测 `scrolledToActive: true`、activeLabel=主问题 ✓ |
| 浏览态点节点 → 进 chat（push） | ✓ |
| 右上「多选」→ 勾选 ≤3（`_maxSelection=3`） | hint「点选要合并的 Chat（最多3 个，已选 N）」+ 勾选圆圈；超限 toast ✓ |
| **空会话不可勾**（demo 决策：面板只收有消息的 chat，防计数不一致） | 置灰 + toast「空会话不能参与合并」——实测未播过的主问题被正确置灰 ✓ |
| 底栏「合并 & 创建新 Chat」CTA（`_MergeBottomBar`，<2 禁用） | ✓ 实测 2/3 时启用 |
| 勾完 → 确认（预勾选带入） | `MergeSelectPanel initialPicked`——实测面板 `on=2` 预勾 ✓ |
| 返回语义：多选态先退多选，浏览态回 chat | ✓ |
| 合并写回 | 实测「合并分支」nav-push，内容=两来源拼接（测试合并 + 主剧本分头研究）✓ |

**顺手修**：整树页 CTA 与确认面板按钮 class 撞名（querySelector 点错）→ CTA 改 `ft-merge-btn`。
**入口改线**：composer 圆点环 / ···查看整棵树 → `fullTree`；面包屑主题名 → `themeDetail`（两页分工对齐 1.x：ThemeDetail=浏览+搜索，FullTree=定位+多选合并）。
