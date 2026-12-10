import { useEffect, useRef, useState } from 'react';
import { marked } from 'marked';
import { pinStore, usePins } from '../pins';
import { noteStore } from '../notes';
import { store, useStore } from '../store';
import { PinIcon } from './icons';

/**
 * Pin 对照栏 —— 按 1.x pin_peek_panel.dart 复刻：
 * 右缘把手（26×100 accentLight 竖条，仅 pins>0 显示）→ 全屏 scrim +
 * 居上大卡片（92% 宽 / radius20 / pageBg）+ 横滑 PageView 一页一卡 +
 * 底部黑色圆关闭键；整层从右滑入（280ms easeOutCubic）。
 * 卡片：来源行 + 全文可滚动预览（surface/radius14/hair）+ 来源/存入笔记/移除。
 */
export default function PinPeek() {
  const pins = usePins();
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const pagerRef = useRef<HTMLDivElement>(null);

  // 只显示当前主题的 Pin（Pin spec 带 themeId；切主题后旧 Pin 不干扰）
  const treePins = pins.filter((p) => p.treeId === store.tree.id);

  // 删空后面板自动关闭（1.x _reload 行为）
  useEffect(() => {
    if (open && treePins.length === 0) setOpen(false);
  }, [open, treePins.length]);

  // 切页夹紧（删除当前页后回夹）
  useEffect(() => {
    if (page >= treePins.length) setPage(Math.max(0, treePins.length - 1));
  }, [page, treePins.length]);

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(null), 1600);
  };

  const jumpToSource = (branchId: string, msgId: string) => {
    const branch = s.branches.find((b) => b.id === branchId);
    if (!branch || !branch.messages.some((m) => m.id === msgId)) {
      showToast('内容不存在');
      return;
    }
    store.jumpToMessage(branchId, msgId);
    setOpen(false);
  };

  const saveToNote = (body: string) => {
    if (!body.trim()) return;
    const title = body.replace(/[#*>`_\[\]]/g, '').trim().slice(0, 18) || 'Pin 摘录';
    noteStore.addFromText(title, body);
    showToast('已加入笔记');
  };

  const onPagerScroll = () => {
    const el = pagerRef.current;
    if (!el || el.clientWidth === 0) return;
    setPage(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <>
      {/* 右缘把手（1.x PinEdgeHandle：仅 pins>0 显示；26×100，accentLight + accent 描边） */}
      {treePins.length > 0 && (
        <button className="pin-handle" aria-label="已 Pin" onClick={() => setOpen(true)}>
          <PinIcon size={13} />
          <span className="pin-count">{treePins.length}</span>
        </button>
      )}

      {open && treePins.length > 0 && (
        <div className="peek-overlay">
          {/* 无压暗遮罩（参考图：导航/面包屑/正文全部可见），仅拦截点外关闭 */}
          <div className="peek-scrim" onClick={() => setOpen(false)} />

          {/* 居上大卡片：不盖导航与面包屑（参考图卡顶在面包屑之下） */}
          <div className="peek-card">
            <div className="peek-title">已 Pin</div>
            {treePins.length > 1 && (
              <div className="peek-dots">
                {treePins.map((p, i) => (
                  <span key={p.id} className={`peek-dot${i === page ? ' on' : ''}`} />
                ))}
              </div>
            )}
            {/* 横滑 PageView：一页一张 Pin 卡 */}
            <div className="peek-pager" ref={pagerRef} onScroll={onPagerScroll}>
              {treePins.map((p) => (
                <div key={p.id} className="peek-page">
                  <PinCardBody
                    pin={p}
                    onJump={() => jumpToSource(p.branchId, p.msgId)}
                    onToNote={(body) => saveToNote(body)}
                    onRemove={() => pinStore.remove(p.id)}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 底部关闭键：深色半透明圆 + 下箭头（参考图样式；按下收回对照栏） */}
          <button className="peek-close" aria-label="关闭" onClick={() => setOpen(false)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>

          {toast && <div className="peek-toast">{toast}</div>}
        </div>
      )}
    </>
  );
}

/** 单张 Pin 卡：来源行 + 全文可滚动预览 + 来源 / 存入笔记 / 移除 */
function PinCardBody({
  pin,
  onJump,
  onToNote,
  onRemove,
}: {
  pin: {
    branchId: string;
    msgId: string;
    excerpt: string;
    sourceLabel?: string;
    body?: string;
  };
  onJump: () => void;
  onToNote: (body: string) => void;
  onRemove: () => void;
}) {
  const s = useStore();
  const branch = s.branches.find((b) => b.id === pin.branchId);
  const msg = branch?.messages.find((m) => m.id === pin.msgId);

  // 来源行：固化标签优先；旧数据回查分支；都没有则退主题名
  const sourceLine =
    pin.sourceLabel ??
    (branch ? `${store.tree.title} · ${branch.label}` : store.tree.title);

  // 正文：实时消息 > 创建时固化的全文 > excerpt（旧数据，纯文本渲染）
  const liveBody = msg?.content;
  const bodyText = liveBody ?? pin.body ?? pin.excerpt;
  const renderMd = !!(liveBody || pin.body);
  const html = renderMd ? (marked.parse(bodyText) as string) : '';

  return (
    <div className="pin-card-inner">
      {/* 来源行：图标 + 「主题 · 分支」13px textSecondary 单行省略 */}
      <div className="pin-src-row">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M21 12a8 8 0 0 1-8 8H4l1.7-3.4A8 8 0 1 1 21 12z" strokeLinejoin="round" />
        </svg>
        <span>{sourceLine}</span>
      </div>

      {/* 全文可滚动预览（surface / radius14 / hair，1.x 同参） */}
      <div className="pin-body">
        {renderMd ? (
          <div className="pin-body-scroll md" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <div className="pin-body-scroll pin-body-plain">{bodyText}</div>
        )}
      </div>

      {/* 动作行：spaceEvenly，图标18 + 标签12 */}
      <div className="pin-card-actions">
        <button className="pin-act accent" onClick={onJump}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {/* subdirectory_arrow_right ↪（1.x AppIcons.subdirectoryArrowRight） */}
            <path d="M6 4v8a5 5 0 0 0 5 5h7M14 12l4 4-4 4" />
          </svg>
          <span>来源</span>
        </button>
        <button className="pin-act accent" onClick={() => onToNote(bodyText)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
            <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5" strokeLinecap="round" />
          </svg>
          <span>存入笔记</span>
        </button>
        <button className="pin-act danger" onClick={onRemove}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
          </svg>
          <span>移除</span>
        </button>
      </div>
    </div>
  );
}
