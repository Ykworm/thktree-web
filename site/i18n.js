/* ThkTree 官网 i18n：按浏览器语言自动选择中 / 英，可手动切换并记忆。
 * 用法：<span data-i18n="key">文本</span>，另支持
 * data-i18n-html（含 HTML）、data-i18n-alt（alt）、data-i18n-aria（aria-label）。
 * 注意：标题字体是只含现有 h1 / h2 用字的子集，改了标题类文案后重跑 scripts/site-font-subset.mjs。
 */
(function () {
  "use strict";

  var DICT = {
    zh: {
      /* meta */
      "meta.title": "ThkTree · 把一次追问，长成一棵思考树",
      "meta.desc":
        "ThkTree 是一款树式思考的 AI 对话工具：分支深挖、随时汇合、碎片留痕。移动端与 Web 端官网，含真实交互演示。",
      "meta.ogTitle": "ThkTree · 把一次追问，长成一棵思考树",
      "meta.ogDesc": "分支深挖、随时汇合、碎片留痕——ThkTree 让 AI 对话不再是单行道。",

      /* 导航 */
      "nav.home": "ThkTree 首页",
      "nav.label": "主导航",
      "nav.features": "功能",
      "nav.demo": "演示",
      "nav.gallery": "截图",
      "nav.design": "设计",
      "nav.github": "GitHub 仓库",
      "nav.cta": "打开 GitHub",
      "nav.open": "打开菜单",
      "nav.close": "关闭菜单",

      /* Hero */
      "hero.eyebrow": "AI 对话的树式思考 · Web Demo",
      "hero.h1": '把一次追问，<br />长成一棵<span class="accent accent-underline">思考树</span>',
      "hero.lead":
        "分支深挖、随时汇合、碎片留痕。ThkTree 让 AI 对话不再是单行道——每个方向都能展开，每条路径都有交代。",
      "hero.cta1": "观看演示",
      "hero.cta2": "浏览功能",
      "hero.p1": "三层导航 · 14 个交互剧本",
      "hero.p2": "分支 / 汇合 / 碎片 Clips",
      "hero.p3": "暖纸浅色设计",
      "hero.chip1": "分支 · 就地深挖",
      "hero.chip2": "汇合 · 回到主干",
      "hero.video": "ThkTree 启动与主题导航演示",

      /* 走马灯 */
      "chip.1": "气泡分支",
      "chip.2": "选区分支",
      "chip.3": "方向胶囊",
      "chip.4": "回到主问题 · 汇合",
      "chip.5": "整树合并",
      "chip.6": "Pin 对照栏",
      "chip.7": "碎片 Clips",
      "chip.8": "中断与重试",
      "chip.9": "模型切换",
      "chip.10": "节点搜索",
      "chip.11": "Lab 实验场",
      "chip.12": "笔记",
      "chip.13": "深色模式",

      /* 功能 */
      "feat.h2": "对话，从此有了树形结构",
      "feat.p": "一次对话只有一条线，问题就会越聊越窄。在 ThkTree 里，每个方向都能展开，每条路径都有交代。",
      "feat.1.alt": "气泡分支的三种创建方式表单：总结后创建、使用原始上下文创建、空白分支",
      "feat.1.h3": "气泡分支 · 三种创建方式",
      "feat.1.p":
        "从任何一条消息岔开新路：AI 总结此前上下文开篇、原样带上对话继续，或开一个干净的空白分支——按场景选，不打断主线。",
      "feat.2.alt": "划选文字后浮出的分支与存入按钮",
      "feat.2.h3": "选区分支 · 划选就地深挖",
      "feat.2.p": "看到值得展开的一句话，直接划选它：浮钮即刻出现——针对它单独分支，或先存进碎片库，灵感不再滑走。",
      "feat.3.alt": "聊天气泡下方的研究分支胶囊与动作行",
      "feat.3.h3": "方向胶囊 · 分叉点快捷切换",
      "feat.3.p":
        "关键分叉点上，方向以胶囊呈现：「研究分支：本地优先」「研究分支：云同步」一键开播，主问题始终在原地等你回来。",
      "feat.4.alt": "回到主问题页面，两个分支的结论等待汇合",
      "feat.4.h3": "回到主问题 · 汇合",
      "feat.4.p": "各分支的研究成果要能回到主干：汇集各分支的结论，一步写回主问题，树重新闭合——分得出去，也收得回来。",
      "feat.5.alt": "Pin 对照栏面板，钉住的关键消息可随时对照",
      "feat.5.h3": "Pin 对照栏 · 边聊边对照",
      "feat.5.p": "把关键消息钉在右缘，展开成卡片面板：聊到哪里都不丢上下文，随时回看原始出处，对照着继续问。",

      /* 演示 */
      "demo.kicker": "Live Demo",
      "demo.h2": "看它跑起来",
      "demo.p": "以下均为 Web demo 实录——剧本驱动的完整交互回放，点击画面放大播放，控制条可全屏。",
      "demo.1.aria": "播放：气泡分支演示",
      "demo.1.t": "气泡分支",
      "demo.1.s": "三模式创建分支",
      "demo.2.aria": "播放：方向胶囊演示",
      "demo.2.t": "方向胶囊",
      "demo.2.s": "分叉点快捷分支",
      "demo.3.aria": "播放：回到主问题汇合演示",
      "demo.3.t": "回到主问题",
      "demo.3.s": "汇集分支结论 · 汇合",
      "demo.4.aria": "播放：碎片 Clips 演示",
      "demo.4.t": "碎片 Clips",
      "demo.4.s": "划选存入 · 抽屉取出",
      "demo.lightbox.aria": "演示视频",
      "demo.lightbox.close": "关闭",

      /* 画廊 */
      "gallery.h2": "界面一瞥",
      "gallery.p": "从 40+ 张实录截图中精选 10 张——暖纸浅色，五色节点。",
      "gallery.prev": "上一组截图",
      "gallery.next": "下一组截图",
      "gallery.track": "截图列表，可横向滚动",
      "g.1.alt": "主题列表页",
      "g.1.t": "主题列表",
      "g.1.s": "知识库按主题归档",
      "g.2.alt": "主题详情 chat 树",
      "g.2.t": "chat 树",
      "g.2.s": "节点即会话，层级一目了然",
      "g.3.alt": "播完的动作行与方向胶囊",
      "g.3.t": "动作行",
      "g.3.s": "播完即现分支胶囊",
      "g.4.alt": "选择创建方式表单",
      "g.4.t": "创建方式",
      "g.4.s": "三模式分支表单",
      "g.5.alt": "Lab 关键词分析结果页",
      "g.5.t": "关键词排行榜",
      "g.5.s": "Lab 实验场 · 分析完成",
      "g.6.alt": "汇合屏与已确认卡片",
      "g.6.t": "汇合屏",
      "g.6.s": "汇集分支结论写回主问题",
      "g.7.alt": "整树页与多选态",
      "g.7.t": "整树视图",
      "g.7.s": "多选合并 ≤ 3 个节点",
      "g.8.alt": "Pin 卡片面板",
      "g.8.t": "Pin 对照栏",
      "g.8.s": "卡片式面板",
      "g.9.alt": "碎片抽屉",
      "g.9.t": "碎片抽屉",
      "g.9.s": "存入的内容在这里",
      "g.10.alt": "节点搜索命中与祖先",
      "g.10.t": "节点搜索",
      "g.10.s": "命中与祖先链高亮",

      /* 设计 */
      "design.h2": "Warm Paper · 暖纸设计语言",
      "design.p1":
        "全站取色自 ThkTree 的 Warm Paper 设计系统：暖白纸面打底，雾蓝作为强调，香槟金与 Matte Gold 负责点缀——安静、耐读，适合长时间思考。",
      "design.p2": "树上的五色节点对应不同的研究方向，分类靠颜色，不靠加粗。",
      "design.note": "浅色为主 · 深色模式随系统 · 圆角 12px · 触控目标 44px",
      "design.palette": "主题色板",
      "sw.1": "暖纸白",
      "sw.2": "雾蓝 Accent",
      "sw.3": "香槟金",
      "sw.4": "Matte Gold",
      "sw.5": "节点 · 鼠尾草",
      "sw.6": "节点 · 陶土",
      "sw.7": "节点 · 金黄",
      "sw.8": "节点 · 梅紫",

      /* CTA / 页脚 */
      "cta.h2": "准备好把对话长成树了吗？",
      "cta.p": "打开本地 Web demo，14 个交互剧本等你亲手跑一遍——分支、汇合、碎片，一次看全。",
      "cta.icon": "ThkTree App 图标",
      "cta.1": "打开 GitHub 仓库",
      "cta.2": "再看一遍演示",
      "footer.copy": "截图与视频均为本仓库 Web demo 实录 · © 2026 ThkTree",
      "misc.top": "回到顶部",
    },

    en: {
      /* meta */
      "meta.title": "ThkTree · Turn one question into a thinking tree",
      "meta.desc":
        "ThkTree is a tree-shaped AI conversation tool: branch deep, converge anytime, clip what matters. Mobile & web landing with real interaction demos.",
      "meta.ogTitle": "ThkTree · Turn one question into a thinking tree",
      "meta.ogDesc":
        "Branch deep, converge anytime, clip what matters — ThkTree turns AI chat into a tree, not a single line.",

      /* nav */
      "nav.home": "ThkTree home",
      "nav.label": "Main navigation",
      "nav.features": "Features",
      "nav.demo": "Demo",
      "nav.gallery": "Screenshots",
      "nav.design": "Design",
      "nav.github": "GitHub repository",
      "nav.cta": "Open GitHub",
      "nav.open": "Open menu",
      "nav.close": "Close menu",

      /* hero */
      "hero.eyebrow": "Tree-shaped thinking with AI · Web Demo",
      "hero.h1":
        'Turn one question,<br />into a <span class="accent accent-underline">thinking tree</span>',
      "hero.lead":
        "Branch deep, converge anytime, clip what matters. ThkTree turns AI chat into a tree, not a single line — every direction can unfold, every path gets its answer.",
      "hero.cta1": "Watch the demo",
      "hero.cta2": "Explore features",
      "hero.p1": "3-level navigation · 14 scripted flows",
      "hero.p2": "Branch / Converge / Clips",
      "hero.p3": "Warm Paper light theme",
      "hero.chip1": "Branch · dig in place",
      "hero.chip2": "Converge · back to root",
      "hero.video": "ThkTree startup and topic navigation demo",

      /* marquee */
      "chip.1": "Bubble branch",
      "chip.2": "Selection branch",
      "chip.3": "Direction capsules",
      "chip.4": "Back to root · Converge",
      "chip.5": "Whole-tree merge",
      "chip.6": "Pin compare rail",
      "chip.7": "Clips",
      "chip.8": "Pause & retry",
      "chip.9": "Model switching",
      "chip.10": "Node search",
      "chip.11": "Lab",
      "chip.12": "Notes",
      "chip.13": "Dark mode",

      /* features */
      "feat.h2": "Conversations, now with a tree structure",
      "feat.p":
        "A single-threaded chat keeps narrowing the question. In ThkTree every direction can unfold — and every path gets its answer.",
      "feat.1.alt": "Branch creation form: summarize first, original context, or blank branch",
      "feat.1.h3": "Bubble branch · three ways to fork",
      "feat.1.p":
        "Fork from any message: let AI summarize the context first, continue with the original thread, or open a clean blank branch — pick what fits, without breaking the main line.",
      "feat.2.alt": "Floating branch and save buttons after selecting text",
      "feat.2.h3": "Selection branch · dig in place",
      "feat.2.p":
        "Select a sentence worth following and the floating buttons appear: branch on that exact line, or stash it into Clips before the thought slips away.",
      "feat.3.alt": "Research branch capsules and action row under the chat bubble",
      "feat.3.h3": "Direction capsules · fork in one tap",
      "feat.3.p":
        "At key forks, directions arrive as capsules — one tap starts a research branch while the root question stays right where you left it.",
      "feat.4.alt": "Back-to-root screen with two branch conclusions ready to converge",
      "feat.4.h3": "Back to root · Converge",
      "feat.4.p":
        "Branch findings return to the trunk: gather every conclusion, write it back to the root question, and the tree closes again — branch out and still find your way home.",
      "feat.5.alt": "Pin compare rail panel with a pinned message",
      "feat.5.h3": "Pin rail · compare while you chat",
      "feat.5.p":
        "Pin key messages to the right rail as cards: never lose context, jump back to the source anytime, and keep asking with the original in view.",

      /* demo */
      "demo.kicker": "Live Demo",
      "demo.h2": "See it run",
      "demo.p":
        "Real recordings of the web demo below — full scripted interaction replays. Click a screen to enlarge and play; the controls can go fullscreen.",
      "demo.1.aria": "Play: bubble branch demo",
      "demo.1.t": "Bubble branch",
      "demo.1.s": "Three ways to fork",
      "demo.2.aria": "Play: direction capsules demo",
      "demo.2.t": "Direction capsules",
      "demo.2.s": "Quick-branch at forks",
      "demo.3.aria": "Play: back-to-root converge demo",
      "demo.3.t": "Back to root",
      "demo.3.s": "Gather conclusions · Converge",
      "demo.4.aria": "Play: clips demo",
      "demo.4.t": "Clips",
      "demo.4.s": "Select to save · Drawer to reuse",
      "demo.lightbox.aria": "Demo video",
      "demo.lightbox.close": "Close",

      /* gallery */
      "gallery.h2": "A glance at the UI",
      "gallery.p": "10 picks from 40+ real screenshots — warm paper, five node colors.",
      "gallery.prev": "Previous screenshots",
      "gallery.next": "Next screenshots",
      "gallery.track": "Screenshot list, scroll horizontally",
      "g.1.alt": "Topics list page",
      "g.1.t": "Topics",
      "g.1.s": "Knowledge base organized by topic",
      "g.2.alt": "Topic detail chat tree",
      "g.2.t": "Chat tree",
      "g.2.s": "Nodes are chats — hierarchy at a glance",
      "g.3.alt": "Action row and direction capsules after playback",
      "g.3.t": "Action row",
      "g.3.s": "Branch capsules appear after playback",
      "g.4.alt": "Branch creation form",
      "g.4.t": "Creation modes",
      "g.4.s": "Three-mode branch form",
      "g.5.alt": "Lab keyword analysis results",
      "g.5.t": "Keyword ranking",
      "g.5.s": "Lab · analysis complete",
      "g.6.alt": "Converge screen with confirmed cards",
      "g.6.t": "Converge screen",
      "g.6.s": "Write branch conclusions back to root",
      "g.7.alt": "Whole tree with multi-select",
      "g.7.t": "Whole tree",
      "g.7.s": "Multi-select merge ≤ 3 nodes",
      "g.8.alt": "Pin card panel",
      "g.8.t": "Pin rail",
      "g.8.s": "Card-style panel",
      "g.9.alt": "Clips drawer",
      "g.9.t": "Clips drawer",
      "g.9.s": "Everything you saved lives here",
      "g.10.alt": "Node search with hits and ancestors",
      "g.10.t": "Node search",
      "g.10.s": "Hits & ancestor chain highlighted",

      /* design */
      "design.h2": "Warm Paper · a quiet design language",
      "design.p1":
        "Everything is colored from ThkTree's Warm Paper design system: warm white paper, mist-blue accents, champagne and Matte Gold highlights — calm and readable for long thinking sessions.",
      "design.p2":
        "The five node colors map to different research directions on the tree — categories you can see, not just bold text.",
      "design.note": "Light-first · Dark mode with system · 12px radii · 44px touch targets",
      "design.palette": "Color palette",
      "sw.1": "Warm Paper White",
      "sw.2": "Mist Blue Accent",
      "sw.3": "Champagne Gold",
      "sw.4": "Matte Gold",
      "sw.5": "Node · Sage",
      "sw.6": "Node · Clay",
      "sw.7": "Node · Gold",
      "sw.8": "Node · Plum",

      /* cta / footer */
      "cta.h2": "Ready to grow your conversations into a tree?",
      "cta.p":
        "Open the local web demo and run all 14 scripted flows yourself — branching, converging, clipping, all in one pass.",
      "cta.icon": "ThkTree app icon",
      "cta.1": "Open GitHub repo",
      "cta.2": "Replay the demos",
      "footer.copy": "Screenshots & videos recorded from this repo's web demo · © 2026 ThkTree",
      "misc.top": "Back to top",
    },
  };

  var current = "zh";

  function detect() {
    /* 1. URL 参数优先（可分享指定语言的链接，如 ?lang=en） */
    var m = /[?&]lang=(zh|en)\b/.exec(window.location.search);
    if (m) return m[1];
    /* 2. 用户手动切换过的记忆 */
    try {
      var saved = localStorage.getItem("thktree-lang");
      if (saved === "zh" || saved === "en") return saved;
    } catch (e) {
      /* 隐私模式等场景忽略 */
    }
    /* 3. 浏览器语言 */
    var nav =
      (navigator.languages && navigator.languages[0]) || navigator.language || "zh";
    return String(nav).toLowerCase().indexOf("zh") === 0 ? "zh" : "en";
  }

  function t(key) {
    var table = DICT[current] || DICT.zh;
    return table[key] != null ? table[key] : DICT.zh[key] != null ? DICT.zh[key] : key;
  }

  function setMeta(attr, sel, value) {
    var el = document.head.querySelector(sel);
    if (el) el.setAttribute(attr, value);
  }

  function apply(lang, opts) {
    if (!DICT[lang]) lang = "zh";
    var persist = !!(opts && opts.persist);
    var syncUrl = !!(opts && opts.syncUrl);
    current = lang;
    if (persist) {
      try {
        localStorage.setItem("thktree-lang", lang);
      } catch (e) {
        /* ignore */
      }
    }
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";

    /* 手动切换时把 ?lang= 写进地址栏，方便直接分享某语言版本 */
    if (syncUrl) {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set("lang", lang);
        history.replaceState(null, "", url);
      } catch (e) {
        /* ignore */
      }
    }

    document.title = t("meta.title");
    setMeta("content", 'meta[name="description"]', t("meta.desc"));
    setMeta("content", 'meta[property="og:title"]', t("meta.ogTitle"));
    setMeta("content", 'meta[property="og:description"]', t("meta.ogDesc"));

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      el.innerHTML = t(el.getAttribute("data-i18n-html"));
    });
    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      el.setAttribute("alt", t(el.getAttribute("data-i18n-alt")));
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
    });

    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === lang);
    });
  }

  function init() {
    current = detect();
    apply(current);

    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        apply(btn.getAttribute("data-lang"), { persist: true, syncUrl: true });
      });
    });

    window.ThkTreeI18n = {
      t: t,
      setLang: function (lang) {
        apply(lang, { persist: true, syncUrl: true });
      },
      getLang: function () {
        return current;
      },
    };
  }

  init();
})();
