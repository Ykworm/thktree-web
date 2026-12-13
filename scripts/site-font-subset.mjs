#!/usr/bin/env node
/* 生成官网标题字体的自托管子集：site/assets/fonts/noto-serif-sc-700.subset.woff2
 *
 * 官网的 h1 / h2 用 Noto Serif SC（只用 700 字重）。整字体 8.5MB；此前走 Google Fonts，首访要拉
 * 61KB CSS + 十来个中文分片（约 755KB），还依赖两个境外域名。这里只切出站内标题实际用到的字符
 * （中 / 英标题文案 + 基本拉丁字母），约 20KB、同源单请求。
 *
 * 改动任意 h1 / h2 文案（index.html 或 i18n.js）后重跑，否则新用到的字会回退成系统中文字体：
 *   node scripts/site-font-subset.mjs              重新生成（优先本地缓存；否则走 jsDelivr，不依赖 Google）
 *   node scripts/site-font-subset.mjs <字体文件>    用本地的 NotoSerifSC-Bold（.otf / .ttf / .woff）
 *   node scripts/site-font-subset.mjs --check      只校验现有子集是否覆盖当前标题文案
 * 依赖：Node 18+，PATH 里有 pyftsubset（pip install fonttools brotli）。
 *
 * 官网运行时只请求同源子集，不访问 fonts.googleapis.com / fonts.gstatic.com（国内可访问）。
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const SITE = resolve(fileURLToPath(new URL(import.meta.url)), "../../site");
const FONT_FILE = join(SITE, "assets", "fonts", "noto-serif-sc-700.subset.woff2");
/* 构建机下载整字体：jsDelivr（fontsource）国内通常可达；不要默认打 Google */
const SOURCE_CANDIDATES = [
  "/tmp/thktree-font/dl/NotoSerifSC-700.woff",
  "https://cdn.jsdelivr.net/fontsource/fonts/noto-serif-sc@5.2.5/chinese-simplified-700-normal.woff",
];

// 在沙箱里执行 site/i18n.js，借它的 t() / setLang() 取译文
function loadI18n() {
  const sandbox = {
    location: { search: "", href: "http://localhost/" },
    localStorage: { getItem: () => null, setItem: () => {} },
    navigator: { language: "zh-CN" },
    document: {
      documentElement: {},
      head: { querySelector: () => null },
      querySelectorAll: () => [],
    },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(readFileSync(join(SITE, "i18n.js"), "utf8"), sandbox);
  return sandbox.ThkTreeI18n;
}

// 标题会渲染的全部字符：每个 h1 / h2 的中、英文案，外加基本拉丁字母（任意英文标题都够用）
function headingChars() {
  const i18n = loadI18n();
  const texts = [];
  const html = readFileSync(join(SITE, "index.html"), "utf8");
  for (const [, attrs, inner] of html.matchAll(/<h[12]\b([^>]*)>([\s\S]*?)<\/h[12]>/g)) {
    const key = /data-i18n(?:-html)?="([^"]+)"/.exec(attrs)?.[1];
    // 标签里写着的原文也要收：无 JS 时显示的就是它
    texts.push(inner.replace(/<[^>]+>/g, " "));
    if (!key) continue;
    for (const lang of ["zh", "en"]) {
      i18n.setLang(lang);
      texts.push(i18n.t(key));
    }
  }
  const chars = new Set(texts.join(""));
  for (let c = 0x20; c <= 0x7e; c++) chars.add(String.fromCharCode(c));
  // 空格必须保留（英文标题词间空格），只丢掉换行 / 制表等其它空白
  return [...chars].filter((c) => c === " " || !/\s/.test(c)).sort().join("");
}

// 字体文件可能是下载来的外部数据：Python 一律隔离模式（-I）跑，解释器用 PATH 里 pyftsubset 自己的那个
function runPy(args) {
  let python = "python3";
  try {
    const shim = execFileSync("which", ["pyftsubset"], { encoding: "utf8" }).trim();
    python = /^#!(\S+)/.exec(readFileSync(shim, "utf8"))?.[1] ?? python;
  } catch {
    throw new Error("找不到 pyftsubset，先安装：pip install fonttools brotli");
  }
  return execFileSync(python, ["-I", ...args], { encoding: "utf8" });
}

// 子集里缺哪些字（返回缺的字符，空串即全覆盖）
function missingGlyphs(fontFile, chars) {
  return runPy([
    "-c",
    [
      "import sys",
      "from fontTools.ttLib import TTFont",
      "cmap = TTFont(sys.argv[1]).getBestCmap()",
      'sys.stdout.write("".join(c for c in sys.argv[2] if ord(c) not in cmap))',
    ].join("\n"),
    fontFile,
    chars,
  ]);
}

async function resolveSourceFont(dir) {
  for (const candidate of SOURCE_CANDIDATES) {
    if (!/^https?:/i.test(candidate)) {
      if (existsSync(candidate)) return candidate;
      continue;
    }
    try {
      const res = await fetch(candidate);
      if (!res.ok) continue;
      const file = join(dir, "NotoSerifSC-700.woff");
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      return file;
    } catch {
      /* 试下一个源 */
    }
  }
  throw new Error(
    "找不到整字体：请传入本地 NotoSerifSC-Bold（.otf/.ttf/.woff），或先放到 /tmp/thktree-font/dl/NotoSerifSC-700.woff",
  );
}

async function main() {
  const [arg] = process.argv.slice(2);
  const chars = headingChars();
  const label = `${[...chars].length} 个字符`;

  if (arg === "--check") {
    const missing = missingGlyphs(FONT_FILE, chars);
    if (missing) {
      throw new Error(`标题字体子集缺字「${missing}」，请重跑 node scripts/site-font-subset.mjs`);
    }
    console.log(`标题字体子集覆盖当前全部标题文案（${label}）`);
    return;
  }

  const tmpDirs = [];
  try {
    let source = arg;
    if (!source) {
      const srcDir = mkdtempSync(join(tmpdir(), "thktree-font-src-"));
      tmpDirs.push(srcDir);
      source = await resolveSourceFont(srcDir);
    }
    const work = mkdtempSync(join(tmpdir(), "thktree-font-work-"));
    tmpDirs.push(work);
    const charsFile = join(work, "chars.txt");
    const out = join(work, "subset.woff2");
    writeFileSync(charsFile, chars);
    runPy([
      "-m",
      "fontTools.subset",
      source,
      `--text-file=${charsFile}`,
      "--flavor=woff2",
      "--name-IDs=0,1,2,3,4,5,6,13,14",
      `--output-file=${out}`,
    ]);
    const missing = missingGlyphs(out, chars);
    if (missing) throw new Error(`整字体里就没有这些字：「${missing}」`);
    writeFileSync(FONT_FILE, readFileSync(out));
    console.log(`已生成 ${FONT_FILE}（${label} → ${readFileSync(out).length} 字节）`);
  } finally {
    for (const dir of tmpDirs) rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((e) => {
  console.error(String(e.message || e));
  process.exit(1);
});
