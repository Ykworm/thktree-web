// 剧本库：主打树（mainTree.ts）之外的模板 + 选文兜底剧本 + demo 关键词应答。
// 主题列表/新建主题从 TREES 注册表取模板；loadTree 切换（demo 无持久化，切换即重开）。

import type { ScriptTree, ScriptTurn } from '../model/types';
import { FALLBACK_SELECTION_TURNS } from './fallbackSelection';
import { mainTree } from './mainTree';

export { FALLBACK_SELECTION_TURNS };

/** 第二棵模板树：事件溯源（PD 4.2 示例题材的紧凑版） */
const costBranch = {
  id: 'opt_es_cost',
  label: '研究分支：存储与运维成本',
  trigger: 'message' as const,
  turns: [
    { id: 'es_c1', role: 'user' as const, content: '先看成本。事件表和快照会把系统变得多贵？' },
    {
      id: 'es_c2',
      role: 'assistant' as const,
      content: `**成本是真的，但重心不在磁盘：**

1. **存储翻倍是暂时的**：事件只增不改，但快照 + 日志压缩后，稳态通常低于想象；真正贵的是 **Schema 演进**——每个事件都要永久向后兼容。
2. **运维心智是持续成本**：快照策略、顺序保证、幂等消费，都是新组件。
3. **读模型重建是隐性账**：投影坏了要能重放，重放要能加速——这是新的基础设施。

一句话：事件溯源把「改数据」的自由，换成了「管历史」的责任。

结论我起草好了，你确认一下：`,
      conclusion: {
        conclusion:
          '事件溯源的成本重心不在磁盘，而在 Schema 演进与投影运维；接受「管历史」的责任才值得上。',
        basis: '成本三条拆解（本分支第 2 条消息）；存储翻倍可用快照压缩缓解，但兼容税不可免除。',
        openQuestions: '① 现有订单系统的事件化改造工作量未评估；② 快照与重放的性能基线未测。',
      },
    },
  ],
};

const replayBranch = {
  id: 'opt_es_replay',
  label: '研究分支：重放语义收益',
  trigger: 'message' as const,
  turns: [
    { id: 'es_r1', role: 'user' as const, content: '再看收益。重放语义到底能换来什么？' },
    {
      id: 'es_r2',
      role: 'assistant' as const,
      content: `**收益集中在「时间维度」：**

1. **审计天然成立**：谁在何时改了什么，事件表就是账本——合规场景近乎白送。
2. **时间旅行调试**：复现线上问题不用猜状态，重放到那一刻即可。
3. **读模型解耦**：报表、搜索、通知各自投影，互不牵连——但代价是最终一致。

注意：收益 #3 与「强一致查询」冲突——事件溯源给的是**用一致性换演进空间**。

结论我起草好了，你确认一下：`,
      conclusion: {
        conclusion:
          '事件溯源的独占收益是审计与时间旅行；读模型解耦可用但引入最终一致——收益本质是「用一致性换演进空间」。',
        basis: '三条收益拆解与一致性代价（本分支第 2 条消息）。',
        openQuestions: '① 团队是否接受最终一致的业务场景未逐项核对；② 投影重建耗时未压测。',
      },
    },
  ],
};

const esT1: ScriptTurn = {
  id: 'es_t1',
  role: 'user',
  content: '我们要不要把订单系统改成事件溯源？给我能下决定的依据，别各打五十大板。',
};

const esT2: ScriptTurn = {
  id: 'es_t2',
  role: 'assistant',
  content: `这个问题分两条线研究，再回来对照：

- **存储与运维成本**：事件表、快照、Schema 演进的真实代价；
- **重放语义收益**：审计、时间旅行、解耦读模型的真实收益。

两条线各拿一张结论卡后，回到主问题对照。也可以直接划选上面某句话单独分支。`,
  branches: [costBranch, replayBranch],
};

export const eventSourcingTree: ScriptTree = {
  id: 'tree_event_sourcing',
  title: '订单系统：要不要事件溯源',
  rootScript: [esT1, esT2],
  selectionFallbackTurns: FALLBACK_SELECTION_TURNS,
  mergeScript: [
    {
      id: 'es_merge_t1',
      role: 'assistant',
      content: `**回到主问题——分支研究汇合**

**已确认结论对照**：

- **成本线**：重心在 Schema 演进与投影运维，不是磁盘；
- **收益线**：独占收益是审计与时间旅行，读模型解耦以最终一致为价。

**冲突点**：成本线说「换掉了改数据的自由」，收益线说「换来了演进空间」——两者不矛盾，但**只有审计/时间旅行是独占收益**；若用不上，成本线单独成立。

**缺口**：

1. 现有系统的事件化改造工作量未估；
2. 团队对最终一致的接受度未核对；
3. 快照与重放的性能基线未测。`,
    },
    {
      id: 'es_merge_t2',
      role: 'assistant',
      content: `**最终结论：**

**仅当审计或时间旅行是硬需求时上事件溯源**；否则用「关系库 + 变更日志（outbox）」拿走大部分收益、避开永久兼容税。

试点建议：先在非核心服务上跑通投影与重放，再谈订单系统。最终结论卡请过目：`,
      conclusion: {
        conclusion:
          '按「审计/时间旅行是否硬需求」决策：是 → 事件溯源；否 → 关系库 + outbox 变更日志，不背永久兼容税。',
        basis: '两分支已确认结论对照——独占收益 vs 成本重心（见汇合分析的冲突点拆解）。',
        openQuestions: '① 改造工作量未估；② 性能基线未测——两个缺口关闭前先非核心试点。',
      },
    },
  ],
};

/** 主题注册表（新建主题的模板来源） */
export const TREES: ScriptTree[] = [mainTree, eventSourcingTree];

/** demo 关键词应答：剧本外输入的有据回应（比 canned 单条更像活的） */
export function replyFor(input: string): string {
  if (/分支|fork/i.test(input)) {
    return '分支是招牌交互：**点任意 AI 消息下的「分支」按钮**弹出研究方向；**划选一段文字**则浮出「分支 / 存入」双按钮，以选区为引开新线或存进碎片库。';
  }
  if (/结论|卡片/.test(input)) {
    return '每条研究分支走到末尾，AI 起草一张**结论卡**（结论 / 依据 / 未决问题）——你确认后才成为「已确认结论」，汇合只汇集确认过的。';
  }
  if (/汇合|回到主问题|合并/.test(input)) {
    return '两条分支都拿到已确认结论后，主问题页出现 **「回到主问题」按钮**：汇集结论、标出冲突与缺口，最后写回主问题。';
  }
  if (/主题|新建|创建/.test(input)) {
    return '底部 **「主题」tab** 浏览已有研究；右上角 **「新建」** 从模板开一棵新树。';
  }
  if (/笔记/.test(input)) {
    return '底部 **「笔记」tab** 是极简 Markdown 本地编辑——研究过程沉淀成笔记。';
  }
  if (/设置|深色|暗色|外观/.test(input)) {
    return '底部 **「设置」tab → 外观**：浅色 / 深色真实切换，本地记忆。';
  }
  if (/图片|上传/.test(input)) {
    return '图片能力在正式版规划里（本地 OPFS、零服务端）；当前 demo 聚焦分支交互。';
  }
  return '（Demo 模式）对话由预设剧本驱动——正式版本这里接你配置的模型，**API Key 只存在你自己的浏览器里**。试试：点消息下的「分支」、划选文字、或底部 tab 逛一圈。';
}
