import { useMemo, useState } from 'react';
import { orderedBranches } from '@thktree/core';
import { store, useStore } from '../store';
import { NavBar } from './Navigation';
import MoreMenu, { type MoreAction } from './MoreMenu';
import { MergeSelectPanel } from './ChatOverlays';

/**
 * 主题详情页（1.x ThemeDetailScreen / 用户图二参考）：
 * 进入主题后的 chat list = chat 树（分层缩进行）+ 节点标题搜索 + 「＋」新建会话。
 * 点行进入对应节点的 chat；⋯ 菜单 =「合并 & 创建新 Chat」（1.x 树页入口）。
 */
export default function ThemeDetailScreen() {
  const s = useStore();
  const [query, setQuery] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);

  const ordered = orderedBranches(s.branches);

  // 搜索：命中节点 ∪ 其祖先（保留树上下文）；空查询 = 全部
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    const matched = new Set(
      ordered.filter((b) => b.label.toLowerCase().includes(q)).map((b) => b.id),
    );
    for (const b of ordered) {
      if (!matched.has(b.id)) continue;
      let p = b.parentBranchId;
      while (p) {
        matched.add(p);
        p = ordered.find((x) => x.id === p)?.parentBranchId ?? null;
      }
    }
    return ordered.filter((b) => matched.has(b.id));
  }, [ordered, query]);

  const treeActions: MoreAction[] = [
    {
      id: 'merge',
      label: '合并 & 创建新 Chat',
      colorVar: 'var(--color-palette-plum)',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <rect x="4" y="4" width="11" height="11" rx="2.5" />
          <rect x="9.5" y="9.5" width="11" height="11" rx="2.5" />
        </svg>
      ),
      onClick: () => setMergeOpen(true),
    },
  ];

  return (
    <div className={`screen nav-${s.navDir}`}>
      <NavBar
        title={store.tree.title}
        onBack={() => store.goTo('themes')}
        right={
          <button className="nav-more" aria-label="更多" onClick={() => setMoreOpen(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <circle cx="5" cy="12" r="1.9" />
              <circle cx="12" cy="12" r="1.9" />
              <circle cx="19" cy="12" r="1.9" />
            </svg>
          </button>
        }
      />

      {/* 搜索 + 新建（1.x：Search node titles + ＋） */}
      <div className="detail-toolbar">
        <div className="detail-search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M16.5 16.5 21 21" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索节点标题"
          />
          {query && (
            <button className="detail-search-clear" aria-label="清空" onClick={() => setQuery('')}>
              ×
            </button>
          )}
        </div>
        <button
          className="detail-add"
          aria-label="新建会话"
          onClick={() => {
            const nb = store.addNode();
            store.goToBranch(nb.id, 'push');
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5.5v13M5.5 12h13" />
          </svg>
        </button>
      </div>

      {/* chat 树（单卡分层行） */}
      <div className="detail-scroll">
        {ordered.length === 0 ? (
          <div className="detail-empty">
            <p className="empty-title">还没有会话</p>
            <p className="empty-sub">点右上「＋」创建第一个会话。</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="detail-empty">
            <p className="empty-sub">没有匹配「{query}」的节点</p>
          </div>
        ) : (
          <div className="detail-card thk-card">
            {visible.map((b) => (
              <button
                key={b.id}
                className={`detail-row${b.id === s.activeBranchId ? ' active' : ''}`}
                style={{ paddingLeft: 14 + b.depth * 22 }}
                onClick={() => store.goToBranch(b.id, 'push')}
              >
                <span
                  className="detail-dot"
                  style={{
                    borderColor: `var(--color-palette-${['blue', 'sage', 'clay', 'gold', 'plum'][b.depth % 5]})`,
                  }}
                />
                <span className="detail-row-label">{b.label}</span>
                {b.messages.length > 0 && (
                  <span className="detail-row-meta">{b.messages.length}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {moreOpen && <MoreMenu actions={treeActions} onClose={() => setMoreOpen(false)} />}
      {mergeOpen && (
        <MergeSelectPanel
          branches={s.branches}
          activeBranchId={s.activeBranchId}
          onCreate={(ids, title) => {
            store.mergeBranches(ids, title);
            setMergeOpen(false);
          }}
          onClose={() => setMergeOpen(false)}
        />
      )}
    </div>
  );
}
