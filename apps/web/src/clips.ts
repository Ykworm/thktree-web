// 碎片库（Clips）—— 1.x clips-drawer spec 的 demo 适配：
// 全局文本暂存层（非草稿箱非笔记）：选中文本存入 → composer 抽屉取出。
// 数据规则照 spec：trim 去重（重复则刷新 putAt 排最前）、LIFO、上限 18 条静默淘汰。
// 持久化用 localStorage，键格式对齐 spec 的 clips/v1 契约（为将来导出兼容留路）。

import { useSyncExternalStore } from 'react';

export interface Clip {
  id: string;
  text: string;
  createdAt: string;
  putAt: string;
}

interface ClipsFile {
  schema: 'clips/v1';
  updatedAt: string;
  clips: Clip[];
}

const STORAGE_KEY = 'thktree_clips_v1';
const MAX_CLIPS = 18;

function load(): Clip[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as ClipsFile;
    return data.schema === 'clips/v1' ? data.clips : [];
  } catch {
    return [];
  }
}

let clips: Clip[] = load();
const listeners = new Set<() => void>();

function persist(): void {
  const file: ClipsFile = {
    schema: 'clips/v1',
    updatedAt: new Date().toISOString(),
    clips,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(file));
  } catch {
    // 配额满：demo 静默忽略
  }
}

function notify(): void {
  listeners.forEach((fn) => fn());
}

export const clipStore = {
  getSnapshot(): Clip[] {
    return clips;
  },
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  /** 存入：trim 去重（重复刷新 putAt 排最前）、上限 18 FIFO 静默淘汰。返回是否新增 */
  add(text: string): boolean {
    const t = text.trim();
    if (!t) return false;
    const now = new Date().toISOString();
    const existing = clips.findIndex((c) => c.text.trim() === t);
    if (existing >= 0) {
      const [hit] = clips.splice(existing, 1);
      clips = [{ ...hit, putAt: now }, ...clips];
      persist();
      notify();
      return false;
    }
    const id = `clip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    clips = [{ id, text: t, createdAt: now, putAt: now }, ...clips].slice(0, MAX_CLIPS);
    persist();
    notify();
    return true;
  },

  remove(id: string): void {
    clips = clips.filter((c) => c.id !== id);
    persist();
    notify();
  },

  clearAll(): void {
    clips = [];
    persist();
    notify();
  },
};

export function useClips(): Clip[] {
  return useSyncExternalStore(clipStore.subscribe, clipStore.getSnapshot, clipStore.getSnapshot);
}
