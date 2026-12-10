import { useState } from 'react';
import type { BranchMode } from '@thktree/core';

const MODES: { id: BranchMode; label: string; desc: string }[] = [
  { id: 'summarize', label: '总结后创建', desc: 'AI 总结此前上下文，作为新分支开篇' },
  { id: 'raw', label: '使用原始上下文创建', desc: '原样带上此前对话，直接继续' },
  { id: 'blank', label: '空白分支', desc: '开一个干净的临时会话' },
];

/**
 * 选择创建方式（1.x showBranchModeSheet）——纯三模式，与 1.x 一致：
 * - 带选区时顶部展示选区预览（1.x 同参）
 * - 剧本「研究方向」不进此表单（用户要求删除），入口在消息下的方向胶囊
 */
export default function BranchModeSheet({
  selection,
  onCancel,
  onConfirm,
}: {
  selection?: string;
  onCancel: () => void;
  onConfirm: (mode: BranchMode) => void;
}) {
  const [mode, setMode] = useState<BranchMode>('summarize');

  return (
    <>
      <div className="scrim" onClick={onCancel} />
      <div className="sheet mode-sheet">
        <div className="sheet-handle" />
        <div className="mode-title">选择创建方式</div>

        {selection && <div className="mode-preview">{selection}</div>}

        <div className="mode-options">
          {MODES.map((m) => (
            <button
              key={m.id}
              className={`mode-option${mode === m.id ? ' on' : ''}`}
              onClick={() => setMode(m.id)}
            >
              <span className="mode-opt-text">
                <span>{m.label}</span>
                <span className="mode-opt-desc">{m.desc}</span>
              </span>
              <span className="mode-radio" />
            </button>
          ))}
        </div>

        <div className="mode-footer">
          <button className="mode-cancel" onClick={onCancel}>
            取消
          </button>
          <button className="mode-ok" onClick={() => onConfirm(mode)}>
            继续
          </button>
        </div>
      </div>
    </>
  );
}
