import { useRef, useState } from 'react';
import { clipStore, useClips, type Clip } from '../clips';

interface Props {
  onInsert: (text: string) => void;
  onClose: () => void;
}

const LONG_PRESS_MS = 500;

/**
 * 碎片抽屉 —— 按 1.x clips sheet 截图复刻：
 * 三段式头部 Close | Clips | Manage；通栏纯文本行 + 发丝分割线（非卡片块）；
 * 点条目插入输入框光标处（保持打开可连取）；长按 = 纯预览；Manage = 删除/清空。
 */
export default function ClipsSheet({ onInsert, onClose }: Props) {
  const clips = useClips();
  const [manage, setManage] = useState(false);
  const [preview, setPreview] = useState<Clip | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  const startPress = (clip: Clip) => {
    longPressed.current = false;
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      setPreview(clip);
    }, LONG_PRESS_MS);
  };
  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  const tapItem = (clip: Clip) => {
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    onInsert(clip.text); // 保持打开，支持连续取用
  };

  return (
    <>
      {/* 截图中 sheet 上方无压暗：透明遮罩只负责点外关闭 */}
      <div className="scrim clips-scrim" onClick={onClose} />
      <div className="sheet clips-sheet">
        <div className="sheet-handle" />

        {/* 三段式头部：Close | Clips | Manage */}
        <div className="clips-bar">
          <button className="clips-bar-btn" onClick={onClose}>
            Close
          </button>
          <span className="clips-bar-title">Clips</span>
          <button
            className="clips-bar-btn right"
            onClick={() => {
              setManage((m) => !m);
              setConfirmClear(false);
            }}
          >
            {manage ? 'Done' : 'Manage'}
          </button>
        </div>

        {clips.length === 0 && (
          <p className="clips-empty">暂无碎片，划选对话文本点「存入」</p>
        )}

        {/* 通栏行 + 发丝分割线 */}
        <div className="clips-list">
          {clips.map((c) => (
            <div key={c.id} className="clip-row">
              <button
                className="clip-text"
                onClick={() => tapItem(c)}
                onTouchStart={() => startPress(c)}
                onTouchEnd={cancelPress}
                onTouchMove={cancelPress}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setPreview(c);
                }}
              >
                {c.text}
              </button>
              {manage && (
                <button
                  className="clip-delete"
                  onClick={() => {
                    clipStore.remove(c.id);
                    setConfirmClear(false);
                  }}
                >
                  删除
                </button>
              )}
            </div>
          ))}
        </div>

        {manage && clips.length > 0 && (
          <div className="clips-clear-wrap">
            <button
              className={`clips-clear${confirmClear ? ' danger' : ''}`}
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  return;
                }
                clipStore.clearAll();
                setConfirmClear(false);
              }}
            >
              {confirmClear ? '确认清空全部？' : '清空全部'}
            </button>
          </div>
        )}
      </div>

      {/* 长按预览：大卡片、纯查看、点外关闭（spec 3.3） */}
      {preview && (
        <div className="preview-scrim" onClick={() => setPreview(null)}>
          <div className="preview-card thk-card" onClick={(e) => e.stopPropagation()}>
            <div className="preview-head">
              <span>碎片预览</span>
              <button onClick={() => setPreview(null)}>关闭</button>
            </div>
            <div className="preview-body">{preview.text}</div>
          </div>
        </div>
      )}
    </>
  );
}
