// 主题注册表：3 个内置主题 × 3 层 chat 树（含最顶层）。
// 剧本复用：个人知识库 = mainTree 主线；订单系统 = eventSourcing 主线；
// 其余节点为空 chat（进入后输入框直接可用）。mergeScript 仅带结论汇合的主题持有。

import type { ThemeDef } from '../model/types';
import { FALLBACK_SELECTION_TURNS } from './fallbackSelection';
import { mainTree } from './mainTree';
import { eventSourcingTree } from './presets';

export const THEMES: ThemeDef[] = [
  {
    id: 'theme_knowledge',
    title: '个人知识库',
    colorIndex: 0,
    mergeScript: mainTree.mergeScript,
    selectionFallbackTurns: FALLBACK_SELECTION_TURNS,
    nodes: [
      {
        id: 'root',
        label: '主问题：本地优先 vs 云同步',
        parentId: null,
        script: mainTree.rootScript,
      },
      { id: 'principles', label: '架构原则', parentId: 'root' },
      { id: 'tooling', label: '工具选型', parentId: 'root' },
      { id: 'sync', label: '同步方案对比', parentId: 'principles' },
    ],
  },
  {
    id: 'theme_order',
    title: '订单系统技术栈',
    colorIndex: 2,
    mergeScript: eventSourcingTree.mergeScript,
    selectionFallbackTurns: FALLBACK_SELECTION_TURNS,
    nodes: [
      {
        id: 'root',
        label: '要不要事件溯源',
        parentId: null,
        script: eventSourcingTree.rootScript,
      },
      { id: 'migration', label: '迁移路径', parentId: 'root' },
      { id: 'perf', label: '性能基线', parentId: 'root' },
      { id: 'canary', label: '灰度试点', parentId: 'migration' },
    ],
  },
  {
    id: 'theme_ai_tools',
    title: 'AI 工具链',
    colorIndex: 1,
    nodes: [
      { id: 'root', label: 'Agent 框架选型', parentId: null },
      { id: 'memory', label: '记忆方案', parentId: 'root' },
      { id: 'tools', label: '工具调用', parentId: 'root' },
      { id: 'eval', label: '评估方案', parentId: 'memory' },
    ],
  },
];
