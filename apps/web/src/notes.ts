// 笔记存储（从 NotesScreen 抽出为订阅式 store，供「Pin → 存入笔记」复用）。
// localStorage 持久化，结构与原 NotesScreen 一致。

import { useSyncExternalStore } from 'react';

export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

const STORAGE_KEY = 'thktree_notes_v1';

function load(): Note[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Note[];
  } catch {
    return [];
  }
}

let notes: Note[] = load();
const listeners = new Set<() => void>();

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // 配额满：demo 静默忽略
  }
}

function notify(): void {
  listeners.forEach((fn) => fn());
}

export const noteStore = {
  getSnapshot(): Note[] {
    return notes;
  },
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  create(): Note {
    const note: Note = {
      id: `nt_${Date.now()}`,
      title: '未命名笔记',
      content: '',
      updatedAt: Date.now(),
    };
    notes = [note, ...notes];
    persist();
    notify();
    return note;
  },

  addFromText(title: string, content: string): Note {
    const note: Note = {
      id: `nt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      content,
      updatedAt: Date.now(),
    };
    notes = [note, ...notes];
    persist();
    notify();
    return note;
  },

  update(id: string, patch: Partial<Note>): void {
    notes = notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n));
    persist();
    notify();
  },
};

export function useNotes(): Note[] {
  return useSyncExternalStore(noteStore.subscribe, noteStore.getSnapshot, noteStore.getSnapshot);
}
