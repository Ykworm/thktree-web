// 选文分支兜底剧本（{selection} 插值）。
// 独立成文件：mainTree 与 presets 都要引用，放任一侧都会造成循环导入。

import type { ScriptTurn } from '../model/types';

export const FALLBACK_SELECTION_TURNS: ScriptTurn[] = [
  {
    id: 'fb_sel_t1',
    role: 'user',
    content: '我选中了「{selection}」——拆开讲：这句在当前问题里到底意味着什么？',
  },
  {
    id: 'fb_sel_t2',
    role: 'assistant',
    content: `围绕「{selection}」，按三步拆：

1. **它预设了什么**——这句话成立的前提，通常就是争论真正的位置；
2. **谁会反对、依据什么**——找到对立面，比多找论据更有信息量；
3. **它改变你的哪一步决策**——如果这句话为真，你的下一步动作应该不同。

想继续深入：回主题树选一条研究分支，或针对新选区再次分支。`,
  },
];
