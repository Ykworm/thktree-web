# ThkTree Web (2.x)

ThkTree 的 Web 重平台化仓库。当前阶段：**面试用移动端交互 demo**（见 `docs/_tmp/web-demo-interview.md`），长期路线见 `docs/_tmp/web-replatform.md`。

## 结构

```
packages/core   # 领域模型 + mock 回放引擎 + 剧本（框架无关纯 TS）
packages/ui     # 设计系统：Warm Paper tokens / 四层材质 CSS（真源 1.x design-tokens.yaml）
apps/web        # React + Vite 移动端 demo 壳
```

## 开发

```bash
pnpm install
pnpm dev        # http://127.0.0.1:5173
pnpm typecheck
```

## 纪律

- 实现前先读 1.x 规格（见施工包 `docs/_tmp/web-demo-build.md` 的规格引用表）
- core 不依赖 React；接真实 provider 时只换剧本数据源（引擎与 SSE 同管线）
