import type { ReactNode } from 'react';
import type { Branch } from '@thktree/core';
import { store, useStore } from '../store';

export function NavBar({
  title,
  onBack,
  right,
  subtitle,
  onTitleTap,
}: {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
  /** 导航副标题（1.x：模型选择入口「modelId · Provider ∨」） */
  subtitle?: string;
  onTitleTap?: () => void;
}) {
  return (
    <header className="nav-bar">
      <div className="nav-side">
        {onBack && (
          <button className="nav-back" aria-label="返回" onClick={onBack}>
            ‹
          </button>
        )}
      </div>
      {subtitle ? (
        <button className="nav-title-col" onClick={onTitleTap} disabled={!onTitleTap}>
          <span className="nav-title">{title}</span>
          <span className="nav-subtitle">
            {subtitle}
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </button>
      ) : (
        <div className="nav-title">{title}</div>
      )}
      <div className="nav-side nav-right">{right}</div>
    </header>
  );
}

/**
 * 面包屑（1.x chat-breadcrumb-nav spec）：
 * 主题(→主题列表) / 主题名(→主题树) / 祖先分支(可点) / 当前分支(末段不可点)。
 */
export function Breadcrumb() {
  const s = useStore();
  const active = s.branches.find((b) => b.id === s.activeBranchId);
  if (!active) return null;

  const chain: Branch[] = [];
  let cur: Branch | null = active;
  while (cur) {
    chain.unshift(cur);
    const parentId: string | null = cur.parentBranchId;
    cur = parentId === null ? null : (s.branches.find((b) => b.id === parentId) ?? null);
  }

  return (
    <nav className="breadcrumb">
      <button className="crumb" onClick={() => store.goTo('themes')}>
        主题
      </button>
      <span className="crumb-sep"> / </span>
      <button className="crumb" onClick={() => store.goTo('themeDetail')}>
        {store.tree.title}
      </button>
      {chain.map((b, i) => (
        <span key={b.id} className="crumb-group">
          <span className="crumb-sep"> / </span>
          {i === chain.length - 1 ? (
            <span className="crumb current">{b.label}</span>
          ) : (
            <button className="crumb" onClick={() => store.goToBranch(b.id)}>
              {b.label}
            </button>
          )}
        </span>
      ))}
    </nav>
  );
}
