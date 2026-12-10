// store 单例 + React 绑定 + 置顶/自定义主题持久化。
// store 本身在 @thktree/core（框架无关），这里只是 useSyncExternalStore 胶水。

import { useSyncExternalStore } from 'react';
import { THEMES, TreeStore, type ThemeDef } from '@thktree/core';
import type { StoreState } from '@thktree/core';

export const store = new TreeStore(THEMES);

export function useStore(): StoreState {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

// 置顶跨刷新保留（core 只管状态，持久化归 web 层）
const PINNED_KEY = 'thktree_pinned_trees';
try {
  const raw = localStorage.getItem(PINNED_KEY);
  if (raw) store.setPinned(JSON.parse(raw) as string[]);
} catch {
  // 忽略损坏数据
}
let lastPinned = JSON.stringify(store.getSnapshot().pinnedTreeIds);

// 自定义主题跨刷新保留（内置主题不落盘）
const CUSTOM_KEY = 'thktree_custom_themes';
try {
  const raw = localStorage.getItem(CUSTOM_KEY);
  if (raw) store.restoreCustomThemes(JSON.parse(raw) as ThemeDef[]);
} catch {
  // 忽略损坏数据
}
let lastCustom = JSON.stringify(store.allThemes.filter((t) => t.custom));

store.subscribe(() => {
  const pinned = JSON.stringify(store.getSnapshot().pinnedTreeIds);
  if (pinned !== lastPinned) {
    lastPinned = pinned;
    try {
      localStorage.setItem(PINNED_KEY, pinned);
    } catch {
      // 忽略配额错误
    }
  }
  const custom = JSON.stringify(store.allThemes.filter((t) => t.custom));
  if (custom !== lastCustom) {
    lastCustom = custom;
    try {
      localStorage.setItem(CUSTOM_KEY, custom);
    } catch {
      // 忽略配额错误
    }
  }
});
