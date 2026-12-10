// 关键词抽取（1.x keywordRanking「分析」的前端轻量版）：
// CJK 二元组频次 + ASCII 词频，过滤停用字，取 top N。纯计算，无 LLM。

const STOP = new Set(
  '的了是在有和我你他她它这那么但而且就都还把被从对为以与及或之其也很太再又如果虽然然后因为所以个们着过啊吧呢嘛什么怎么因为但是然后可以自己一个没有现在'.split(
    '',
  ),
);

export interface Keyword {
  word: string;
  count: number;
}

export function extractKeywords(texts: string[], top = 10): Keyword[] {
  const freq = new Map<string, number>();
  const bump = (w: string) => freq.set(w, (freq.get(w) ?? 0) + 1);

  for (const t of texts) {
    // ASCII 词（框架名/术语：flutter、tauri、sqlite…）
    for (const m of t.toLowerCase().matchAll(/[a-z][a-z0-9+.#-]{2,}/g)) {
      bump(m[0]);
    }
    // CJK 连续段 → 二元组
    for (const run of t.match(/[一-鿿]+/g) ?? []) {
      for (let i = 0; i + 1 < run.length; i++) {
        const bg = run.slice(i, i + 2);
        if (STOP.has(bg[0]) || STOP.has(bg[1])) continue;
        bump(bg);
      }
    }
  }

  return [...freq]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([word, count]) => ({ word, count }));
}
