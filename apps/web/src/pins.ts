// 消息 Pin（1.x pin_storage.dart 的 demo 适配）：
// 被钉住的消息进「对照栏」——右缘把手拉出查看，上限 5 条（满员拦截不淘汰，对齐 l10n 文案）。
// 按 treeId 隔离（Pin spec 有 themeId 字段）：切主题只显示当前主题的 Pin。
// 1.x 存 excerpt ~100 字符作卡片摘要；「存入笔记」时由调用方回查完整消息。

import { useSyncExternalStore } from 'react';

export interface Pin {
  id: string;
  kind: 'message';
  treeId: string;
  branchId: string;
  msgId: string;
  excerpt: string;
  /** 创建时固化的「主题 · 分支」来源行（demo 消息不跨刷新持久，不能只靠回查） */
  sourceLabel?: string;
  /** 创建时固化的消息全文（同上；缺省时回退 excerpt 纯文本渲染） */
  body?: string;
  createdAt: string;
}

const STORAGE_KEY = 'thktree_pins_v1';
const MAX_PINS = 5;

function load(): Pin[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as { schema: string; pins: Pin[] };
    return data.schema === 'pins/v1' ? data.pins : [];
  } catch {
    return [];
  }
}

let pins: Pin[] = load();
const listeners = new Set<() => void>();

function persist(): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schema: 'pins/v1', updatedAt: new Date().toISOString(), pins }),
    );
  } catch {
    // 配额满：demo 静默忽略
  }
}

function notify(): void {
  listeners.forEach((fn) => fn());
}

export type PinAddResult = 'ok' | 'limit' | 'dup';

export const pinStore = {
  getSnapshot(): Pin[] {
    return pins;
  },
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  isPinned(msgId: string): boolean {
    return pins.some((p) => p.msgId === msgId);
  },

  /** 加入对照栏：同锚点去重、上限 5 满员拦截（1.x _pinMessage 语义） */
  add(input: {
    treeId: string;
    branchId: string;
    msgId: string;
    excerpt: string;
    sourceLabel?: string;
    body?: string;
  }): PinAddResult {
    if (pins.some((p) => p.msgId === input.msgId)) return 'dup';
    if (pins.length >= MAX_PINS) return 'limit';
    const pin: Pin = {
      id: `pin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      kind: 'message',
      createdAt: new Date().toISOString(),
      ...input,
    };
    pins = [pin, ...pins];
    persist();
    notify();
    return 'ok';
  },

  remove(id: string): void {
    pins = pins.filter((p) => p.id !== id);
    persist();
    notify();
  },

  removeByMsg(msgId: string): void {
    pins = pins.filter((p) => p.msgId !== msgId);
    persist();
    notify();
  },
};

export function usePins(): Pin[] {
  return useSyncExternalStore(pinStore.subscribe, pinStore.getSnapshot, pinStore.getSnapshot);
}
