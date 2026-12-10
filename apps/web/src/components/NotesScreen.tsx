import { useMemo, useState } from 'react';
import { marked } from 'marked';
import { noteStore, useNotes } from '../notes';
import { NavBar } from './Navigation';

const fmtDate = (ts: number) => {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** 笔记（demo 级）：localStorage 持久化，列表 + Markdown 编辑/预览 */
export default function NotesScreen() {
  const notes = useNotes();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);

  const editing = notes.find((n) => n.id === editingId) ?? null;

  const previewHtml = useMemo(
    () => (editing && preview ? (marked.parse(editing.content) as string) : ''),
    [editing, preview],
  );

  // 编辑页：返回列表
  if (editing) {
    return (
      <div className="screen">
        <NavBar
          title="编辑笔记"
          onBack={() => setEditingId(null)}
          right={
            <button className="nav-action" onClick={() => setPreview((p) => !p)}>
              {preview ? '编辑' : '预览'}
            </button>
          }
        />
        <div className="note-editor">
          <input
            className="note-title-input"
            value={editing.title}
            onChange={(e) => noteStore.update(editing.id, { title: e.target.value })}
            placeholder="标题"
          />
          {preview ? (
            <div className="note-preview md" dangerouslySetInnerHTML={{ __html: previewHtml }} />
          ) : (
            <textarea
              className="note-textarea"
              value={editing.content}
              onChange={(e) => noteStore.update(editing.id, { content: e.target.value })}
              placeholder="Markdown 正文…（自动保存到本地）"
            />
          )}
          <span className="note-saved">已自动保存 · {fmtDate(editing.updatedAt)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <NavBar
        title="笔记"
        right={
          <button
            className="nav-action"
            onClick={() => setEditingId(noteStore.create().id)}
          >
            新增
          </button>
        }
      />
      <div className="notes-list">
        {notes.length === 0 && (
          <div className="notes-empty">
            <p className="empty-title">还没有笔记</p>
            <p className="empty-sub">研究过程里值得留下的，记下来。</p>
            <button
              className="thk-btn thk-btn-gold"
              onClick={() => setEditingId(noteStore.create().id)}
            >
              写第一条
            </button>
          </div>
        )}
        {notes.map((n) => (
          <button key={n.id} className="note-card thk-card" onClick={() => setEditingId(n.id)}>
            <span className="note-card-title">{n.title}</span>
            <span className="note-card-snippet">{n.content.split('\n')[0] || '（空）'}</span>
            <span className="note-card-date">{fmtDate(n.updatedAt)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
