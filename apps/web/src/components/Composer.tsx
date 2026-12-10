import { useEffect, useRef, useState } from 'react';
import { store, useStore } from '../store';
import ClipsSheet from './ClipsSheet';

/**
 * 输入区 —— 按 1.x chat_composer.dart 复刻：
 * 大白瓷胶囊两行：输入行（+ 前缀 / 输入框 / 碎片圆钮 / 发送圆钮）+
 * 工具行（联网搜索 / 深度思考 chips + 右侧「查看整棵树」入口）。
 * 白瓷壳阴影、chips 激活态、圆钮无底色纯图标，均取自 1.x 源码。
 */
export default function Composer() {
  const s = useStore();
  const [text, setText] = useState('');
  const [clipsOpen, setClipsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // 工具开关（1.x 默认：联网搜索关 / 深度思考关；参考图联网搜索为开态）
  const [webSearch, setWebSearch] = useState(
    () => localStorage.getItem('thktree_web_search') !== '0',
  );
  const [deepThinking, setDeepThinking] = useState(
    () => localStorage.getItem('thktree_deep_thinking') === '1',
  );
  const ref = useRef<HTMLTextAreaElement>(null);
  const streaming = !!s.streaming;

  useEffect(() => {
    localStorage.setItem('thktree_web_search', webSearch ? '1' : '0');
  }, [webSearch]);
  useEffect(() => {
    localStorage.setItem('thktree_deep_thinking', deepThinking ? '1' : '0');
  }, [deepThinking]);

  const showToast = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 1800);
  };

  const autoGrow = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  };

  const send = () => {
    if (streaming) {
      store.stop();
      return;
    }
    const t = text.trim();
    if (!t) return;
    store.sendUser(t);
    setText('');
    requestAnimationFrame(() => {
      if (ref.current) ref.current.style.height = 'auto';
    });
  };

  // 碎片插入到光标位置（spec 3.2：插入后抽屉保持打开）
  const insertClip = (clipText: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? start;
    const next = text.slice(0, start) + clipText + text.slice(end);
    setText(next);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = start + clipText.length;
      el.setSelectionRange(pos, pos);
      autoGrow();
    });
  };

  return (
    <div className="composer">
      <div className="composer-shell thk-porcelain">
        {/* 输入行：无「+」——1.x 条件渲染（onImagePick != null 才有 prefix），
            demo 图片为 Out 项 = 无 image pick，按源码条件不显示 */}
        <div className="composer-input-row">
          <textarea
            ref={ref}
            rows={1}
            placeholder="输入问题…（demo 由剧本驱动）"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              autoGrow();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          {/* 碎片：无底色纯图标（1.x _CircleIconButton；archivebox 形：盖条 + 宽体，勿画成垃圾桶） */}
          <button
            className="composer-icon-btn"
            onClick={() => setClipsOpen((o) => !o)}
            aria-label="碎片抽屉"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
              <rect x="4" y="4.5" width="16" height="3.4" rx="1.3" />
              <rect x="5.6" y="9.4" width="12.8" height="10.6" rx="2" />
            </svg>
          </button>
          {/* 发送 = arrow_up_circle.fill 字形；1.x 空输入也保持 enabled（_send 内部判空） */}
          <button
            className="composer-icon-btn send-glyph"
            onClick={send}
            aria-label={streaming ? '停止' : '发送'}
          >
            {streaming ? (
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
                <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
              </svg>
            ) : (
              <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden>
                <circle cx="12" cy="12" r="10" fill="currentColor" />
                <path d="M12 16.4V8.4M8.6 11.8 12 8.4l3.4 3.4" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
            )}
          </button>
        </div>

        {/* 工具行：chips 无背景直接放胶囊内 + 右侧查看整棵树 */}
        <div className="composer-tools-row">
          <button
            className={`tool-chip${webSearch ? ' on' : ''}`}
            onClick={() => {
              setWebSearch((v) => !v);
              showToast(`联网搜索${webSearch ? '已关闭' : '已开启'} · Demo 占位`);
            }}
          >
            联网搜索
          </button>
          <button
            className={`tool-chip${deepThinking ? ' on' : ''}`}
            onClick={() => {
              setDeepThinking((v) => !v);
              showToast(`深度思考${deepThinking ? '已关闭' : '已开启'} · Demo 占位`);
            }}
          >
            深度思考
          </button>
          <span className="tools-spacer" />
          {/* 查看整棵树（1.x _ViewTreeEntry：accountTree icon-only，accent） */}
          <button
            className="tree-entry"
            aria-label="查看整棵树"
            onClick={() => store.goTo('fullTree')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <circle cx="19" cy="12" r="1.9" />
              <circle cx="16.95" cy="16.95" r="1.9" />
              <circle cx="12" cy="19" r="1.9" />
              <circle cx="7.05" cy="16.95" r="1.9" />
              <circle cx="5" cy="12" r="1.9" />
              <circle cx="7.05" cy="7.05" r="1.9" />
              <circle cx="12" cy="5" r="1.9" />
              <circle cx="16.95" cy="7.05" r="1.9" />
            </svg>
          </button>
        </div>
      </div>

      {clipsOpen && <ClipsSheet onInsert={insertClip} onClose={() => setClipsOpen(false)} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
