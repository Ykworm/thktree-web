import { useRef, useState } from 'react';
import { store, useStore } from '../store';

const PALETTE = [
  'var(--color-palette-blue)',
  'var(--color-palette-sage)',
  'var(--color-palette-clay)',
  'var(--color-palette-gold)',
  'var(--color-palette-plum)',
];

/** 1.x 主题卡的 Y 形分叉图标（fork with arrow tips） */
const ForkIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 21v-7M12 14 6.5 8.5M12 14l5.5-5.5" />
    <path d="M4.5 10 6.5 8.5 8 10.5M16 8l1.5 1.5L19.5 6.5" />
  </svg>
);

const PinIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M14.2 2.8a1.6 1.6 0 0 0-2.3 0l-.6.6 4.6 4.6.6-.6a1.6 1.6 0 0 0 0-2.3l-2.3-2.3zM12.4 5.6 5.3 12.7l-.9 4.2a1 1 0 0 0 1.1 1.1l4.2-.9 7.1-7.1-4.4-4.4z" />
  </svg>
);

/**
 * 主题列表页（1.x Themes tab 根屏 / 用户图一参考）：
 * 大标题 + 右上「＋」新建主题；卡片 = Y 图标 + 标题 + 会话数 + chevron；
 * 进入卡片 → 主题详情（chat 树）。启动即落此页（先选/建主题再进 chat）。
 */
export default function ThemesScreen() {
  const s = useStore();
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [actionFor, setActionFor] = useState<string | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  const themes = store.allThemes;

  const openTheme = (id: string) => store.openTheme(id);

  const startPress = (id: string) => {
    longPressed.current = false;
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      setActionFor(id);
    }, 550);
  };
  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };
  const tapTheme = (id: string) => {
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    openTheme(id);
  };

  const actionTheme = themes.find((t) => t.id === actionFor);
  const actionPinned = actionTheme ? s.pinnedTreeIds.includes(actionTheme.id) : false;

  return (
    <div className="screen">
      {/* 大标题头（1.x iOS large title：左标题右＋） */}
      <div className="large-title-bar">
        <h1>主题</h1>
        <button className="large-title-add" aria-label="新建主题" onClick={() => setCreateOpen(true)}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5.5v13M5.5 12h13" />
          </svg>
        </button>
      </div>

      <div className="themes-list">
        {themes.map((t) => {
          const isPinned = s.pinnedTreeIds.includes(t.id);
          return (
            <div
              key={t.id}
              className="theme-card thk-card"
              role="button"
              tabIndex={0}
              onClick={() => tapTheme(t.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') openTheme(t.id);
              }}
              onTouchStart={() => startPress(t.id)}
              onTouchEnd={cancelPress}
              onTouchMove={cancelPress}
              onMouseDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                startPress(t.id);
              }}
              onMouseUp={cancelPress}
              onMouseLeave={cancelPress}
              onContextMenu={(e) => {
                e.preventDefault();
                setActionFor(t.id);
              }}
            >
              <span className="theme-icon" style={{ color: PALETTE[t.colorIndex % 5] }}>
                <span
                  className="theme-icon-bg"
                  style={{ background: `color-mix(in srgb, ${PALETTE[t.colorIndex % 5]} 14%, transparent)` }}
                />
                <ForkIcon />
              </span>
              <span className="theme-main">
                <span className="theme-title">
                  {isPinned && (
                    <span className="pin-badge" aria-label="已置顶">
                      <PinIcon />
                    </span>
                  )}
                  {t.title}
                </span>
                <span className="theme-meta">
                  {t.nodes.length} 个会话
                  {t.mergeScript ? ' · 含汇合' : ''}
                  {t.custom ? ' · 自定义' : ''}
                </span>
              </span>
              <button
                className={`pin-toggle${isPinned ? ' on' : ''}`}
                aria-label={isPinned ? '取消置顶' : '置顶'}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  store.togglePin(t.id);
                }}
              >
                <PinIcon />
              </button>
              <svg className="theme-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M9 5l7 7-7 7" />
              </svg>
            </div>
          );
        })}
        <p className="themes-hint">点卡片进主题详情（chat 树）· 长按/右键可置顶</p>
      </div>

      {/* 新建主题 */}
      {createOpen && (
        <>
          <div className="scrim" onClick={() => setCreateOpen(false)} />
          <div className="sheet">
            <div className="sheet-handle" />
            <div className="mode-title">新建主题</div>
            <input
              className="merge-title-input"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="主题名称"
              autoFocus
            />
            <div className="mode-footer">
              <button className="mode-cancel" onClick={() => setCreateOpen(false)}>
                取消
              </button>
              <button
                className="mode-ok"
                onClick={() => {
                  const title = newTitle.trim();
                  if (!title) return;
                  const theme = store.addCustomTheme(title);
                  setNewTitle('');
                  setCreateOpen(false);
                  store.openTheme(theme.id);
                }}
              >
                创建
              </button>
            </div>
          </div>
        </>
      )}

      {/* 主题长按 Action Sheet：置顶/取消置顶 */}
      {actionTheme && (
        <>
          <div className="scrim" onClick={() => setActionFor(null)} />
          <div className="sheet">
            <div className="sheet-handle" />
            <div className="sheet-title">{actionTheme.title}</div>
            <button
              className="sheet-option"
              onClick={() => {
                store.togglePin(actionTheme.id);
                setActionFor(null);
              }}
            >
              <span className="opt-label">{actionPinned ? '取消置顶' : '置顶主题'}</span>
              <span className="opt-desc">
                {actionPinned ? '恢复按默认顺序排列' : '排到主题列表最前'}
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
