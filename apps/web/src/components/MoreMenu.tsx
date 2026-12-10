import type { ReactNode } from 'react';

export interface MoreAction {
  id: string;
  label: string;
  colorVar: string; // CSS 变量名，如 var(--color-accent)
  icon: ReactNode;
  onClick: () => void;
}

/**
 * 「···」更多菜单（1.x _showMoreActions → ThkGridBottomSheet 网格动作）：
 * 圆形淡色底图标 + 标签，三列网格，底部 sheet 弹出。
 */
export default function MoreMenu({
  actions,
  onClose,
}: {
  actions: MoreAction[];
  onClose: () => void;
}) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet more-sheet">
        <div className="sheet-handle" />
        <div className="more-grid">
          {actions.map((a) => (
            <button
              key={a.id}
              className="more-item"
              style={{ ['--ac' as string]: a.colorVar }}
              onClick={() => {
                onClose();
                a.onClick();
              }}
            >
              <span className="more-icon">{a.icon}</span>
              <span className="more-label">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
