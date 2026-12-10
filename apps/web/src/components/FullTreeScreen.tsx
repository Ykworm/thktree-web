import { useEffect, useState } from 'react';
import { orderedBranches } from '@thktree/core';
import { store, useStore } from '../store';
import { NavBar } from './Navigation';
import { MergeSelectPanel } from './ChatOverlays';

/**
 * 整棵树页（1.x FullTreeScreen 对齐）：
 * - 浏览态：全节点展开，进入自动滚动**定位并高亮当前 chat 节点**，点节点进 chat
 * - 右上「多选」→ 勾选 ≤3（1.x _maxSelection=3）→ 底栏「合并 & 创建新 Chat」CTA
 * - 多选态无「完成」：返回先退出多选，再返回才回 chat（1.x 同逻辑）
 */
export default function FullTreeScreen() {
  const s = useStore();
  const [multi, setMulti] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const ordered = orderedBranches(s.branches);

  // 进入即定位当前 chat 节点（1.x _needsInitialScroll + highlight）
  useEffect(() => {
    const el = document.querySelector('.detail-row.active');
    el?.scrollIntoView({ block: 'center' });
  }, []);

  const showToast = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 1800);
  };

  const togglePick = (id: string) => {
    setPicked((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (cur.length >= 3) {
        showToast('最多选择 3 个 chat 进行合并');
        return cur;
      }
      return [...cur, id];
    });
  };

  return (
    <div className={`screen nav-${s.navDir}`}>
      <NavBar
        title={multi ? '选择要合并的 Chat' : store.tree.title}
        onBack={() => {
          // 多选态：返回先退出多选（1.x 无完成键）
          if (multi) {
            setMulti(false);
            setPicked([]);
            return;
          }
          store.goTo('chat');
        }}
        right={
          !multi ? (
            <button className="nav-action" onClick={() => setMulti(true)}>
              多选
            </button>
          ) : undefined
        }
      />

      {multi && (
        <div className="ft-hint">
          点选要合并的 Chat（最多 3 个，已选 {picked.length}）
        </div>
      )}

      <div className="detail-scroll ft-scroll">
        <div className="detail-card thk-card">
          {ordered.map((b) => {
            const on = picked.includes(b.id);
            const mergeable = b.messages.length > 0;
            // 多选态：空会话不可勾（面板只收有消息的 chat，计数保持一致）
            const disabled = multi && (!mergeable || (!on && picked.length >= 3));
            return (
              <button
                key={b.id}
                data-active={b.id === s.activeBranchId ? '1' : undefined}
                className={`detail-row${b.id === s.activeBranchId ? ' active' : ''}${disabled ? ' disabled' : ''}`}
                style={{ paddingLeft: 14 + b.depth * 22 }}
                onClick={() => {
                  if (multi) {
                    if (!mergeable) {
                      showToast('空会话不能参与合并');
                      return;
                    }
                    togglePick(b.id);
                  } else {
                    store.goToBranch(b.id, 'push');
                  }
                }}
              >
                <span
                  className="detail-dot"
                  style={{
                    borderColor: `var(--color-palette-${['blue', 'sage', 'clay', 'gold', 'plum'][b.depth % 5]})`,
                  }}
                />
                <span className="detail-row-label">{b.label}</span>
                {multi ? (
                  <span className={`ft-check${on ? ' on' : ''}`}>
                    {on && (
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l5 5 9-11" />
                      </svg>
                    )}
                  </span>
                ) : (
                  b.messages.length > 0 && (
                    <span className="detail-row-meta">{b.messages.length}</span>
                  )
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 合并底栏（1.x _MergeBottomBar） */}
      {multi && (
        <div className="ft-bottom">
          <span className="ft-count">{picked.length} / 3</span>
          <button
            className="ft-merge-btn"
            disabled={picked.length < 2}
            onClick={() => setMergeOpen(true)}
          >
            合并 & 创建新 Chat
          </button>
        </div>
      )}

      {mergeOpen && (
        <MergeSelectPanel
          branches={s.branches}
          activeBranchId={s.activeBranchId}
          initialPicked={picked}
          onCreate={(ids, title) => {
            store.mergeBranches(ids, title);
            setMergeOpen(false);
          }}
          onClose={() => setMergeOpen(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
