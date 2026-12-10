import { useMemo, useState } from 'react';
import { marked } from 'marked';
import type { Branch, RuntimeMessage } from '@thktree/core';
import { NavBar } from './Navigation';

/** 本次发言（1.x myQuestions：我发出的消息列表，点按跳回原消息） */
export function MyQuestionsSheet({
  messages,
  onJump,
  onClose,
}: {
  messages: RuntimeMessage[];
  onJump: (msgId: string) => void;
  onClose: () => void;
}) {
  const questions = messages.filter((m) => m.role === 'user');
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet questions-sheet">
        <div className="sheet-handle" />
        <div className="mode-title">我发出的消息</div>
        {questions.length === 0 ? (
          <p className="clips-empty">本次对话中还没有发言</p>
        ) : (
          <div className="q-list">
            {questions.map((q) => (
              <button key={q.id} className="q-row" onClick={() => onJump(q.id)}>
                <span className="q-dot" />
                <span className="q-text">{q.content.replace(/\s+/g, ' ')}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/** 原始 Markdown（1.x chatMarkdown：整段对话的 markdown 视图，全屏覆盖层） */
export function MarkdownView({
  messages,
  onClose,
}: {
  messages: RuntimeMessage[];
  onClose: () => void;
}) {
  const items = useMemo(
    () =>
      messages.map((m) => ({
        id: m.id,
        role: m.role,
        html: m.content ? (marked.parse(m.content) as string) : '',
        raw: m.content,
      })),
    [messages],
  );
  return (
    <div className="mdview-overlay">
      <div className="mdview-head">
        <span>原始 Markdown</span>
        <button onClick={onClose}>关闭</button>
      </div>
      <div className="mdview-body">
        {items.length === 0 && <p className="clips-empty">暂无对话内容</p>}
        {items.map((it) => (
          <div key={it.id} className={`mdview-msg ${it.role}`}>
            <div className="mdview-role">{it.role === 'user' ? '我' : 'AI'}</div>
            {it.role === 'user' ? (
              <div className="mdview-user-text">{it.raw}</div>
            ) : (
              <div className="md" dangerouslySetInnerHTML={{ __html: it.html }} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 合并 & 创建新 Chat（merge-chat spec 的 demo 形态）：
 * 勾选 ≤3 个分支 → 输入标题 → 合并历史成新分支并 push。
 * 同 msgId 去重由 store.mergeBranches 负责（前缀克隆共享 id）。
 */
export function MergeSelectPanel({
  branches,
  activeBranchId,
  initialPicked,
  onCreate,
  onClose,
}: {
  branches: Branch[];
  activeBranchId: string;
  /** 整棵树页多选态带入的预勾选（1.x：树页勾完 → 确认页） */
  initialPicked?: string[];
  onCreate: (ids: string[], title: string) => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<string[]>(initialPicked ?? []);
  const [title, setTitle] = useState('合并分支');
  const atLimit = picked.length >= 3;

  const toggle = (id: string) => {
    setPicked((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (cur.length >= 3) return cur;
      return [...cur, id];
    });
  };

  const candidates = branches.filter((b) => b.messages.length > 0);

  return (
    <div className="merge-sel-overlay">
      <NavBar title="合并 & 创建新 Chat" onBack={onClose} />
      <div className="merge-hint">
        {atLimit ? '最多选择 3 个 chat 进行合并' : `已选 ${picked.length} 个（2~3 个）`}
      </div>
      <div className="merge-list">
        {candidates.map((b) => {
          const on = picked.includes(b.id);
          const disabled = !on && atLimit;
          return (
            <button
              key={b.id}
              className={`merge-row${on ? ' on' : ''}${disabled ? ' disabled' : ''}`}
              onClick={() => !disabled && toggle(b.id)}
            >
              <span className="merge-check">
                {on && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.5l5 5 9-11" />
                  </svg>
                )}
              </span>
              <span className="merge-row-label">
                {b.label}
                {b.id === activeBranchId && <span className="merge-cur">当前</span>}
              </span>
              <span className="merge-row-meta">{b.messages.length} 条</span>
            </button>
          );
        })}
      </div>
      <div className="merge-sel-foot">
        <input
          className="merge-title-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="新 Chat 标题"
        />
        <button
          className="merge-create-btn"
          disabled={picked.length < 2}
          onClick={() => onCreate(picked, title)}
        >
          合并 & 创建
        </button>
      </div>
    </div>
  );
}
