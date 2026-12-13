import { useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import { store } from '../store';
import { pinStore, usePins } from '../pins';
import { noteStore } from '../notes';
import type { RuntimeMessage } from '@thktree/core';

marked.setOptions({ gfm: true, breaks: true });

interface Props {
  branchId: string;
  msg: RuntimeMessage;
  /** 仅最后一条 AI 消息显示重试（1.x onRetry 只挂 isLastAssistant） */
  isLastAssistant: boolean;
  onOpenBranch: (m: RuntimeMessage) => void;
}

const MENU_WIDTH = 132;
const MENU_HEIGHT = 112;

export default function MessageBubble({ branchId, msg, isLastAssistant, onOpenBranch }: Props) {
  const html = useMemo(
    () => (msg.content ? (marked.parse(msg.content) as string) : ''),
    [msg.content],
  );
  const pins = usePins();
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isPinned = pins.some((p) => p.msgId === msg.id);

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(null), 1600);
  };

  const openMenu = (x: number, y: number) => {
    const clampedX = Math.min(x, window.innerWidth - MENU_WIDTH - 8);
    const clampedY = Math.min(y, window.innerHeight - MENU_HEIGHT - 8);
    setMenu({ x: Math.max(8, clampedX), y: Math.max(8, clampedY) });
  };

  // 复制全文（1.x _copyToClipboard：真复制 + 图标变绿勾2秒）。
  // clipboard API 在面板失焦时会被拒 → execCommand 兜底，保证真能复制。
  const copyContent = () => {
    setMenu(null);
    if (!msg.content) return;
    const ok = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    const legacyCopy = (): boolean => {
      try {
        const ta = document.createElement('textarea');
        ta.value = msg.content;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const done = document.execCommand('copy');
        ta.remove();
        return done;
      } catch {
        return false;
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(msg.content).then(ok, () => {
        if (legacyCopy()) ok();
        else showToast('复制失败');
      });
    } else if (legacyCopy()) {
      ok();
    } else {
      showToast('复制失败');
    }
  };

  // 存为笔记（1.x onSaveToNote → noteAction）
  const saveToNote = () => {
    setMenu(null);
    const title = msg.content.replace(/[#*>`_\[\]]/g, '').trim().slice(0, 18) || '消息摘录';
    noteStore.addFromText(title, msg.content);
    showToast('已加入笔记');
  };

  // Pin / Unpin（1.x _pinMessage 语义：同锚点去重、上限 5 拦截）
  const handlePin = () => {
    setMenu(null);
    if (isPinned) {
      pinStore.removeByMsg(msg.id);
      showToast('已取消 Pin');
      return;
    }
    const excerpt = msg.content.replace(/\s+/g, ' ').trim().slice(0, 100);
    const branchLabel =
      store.getSnapshot().branches.find((b) => b.id === branchId)?.label ?? '';
    const r = pinStore.add({
      treeId: store.tree.id,
      branchId,
      msgId: msg.id,
      excerpt,
      sourceLabel: `${store.tree.title} · ${branchLabel}`,
      body: msg.content,
    });
    if (r === 'limit') showToast('最多 Pin 5 条，先到抽屉里移除一条');
    else if (r === 'ok') showToast('已 Pin，从屏幕右缘拉出查看');
  };

  if (msg.role === 'user') {
    return (
      <div className="row-user">
        <div className="bubble-user">{msg.content}</div>
      </div>
    );
  }

  return (
    <div className="row-assistant" data-msg-id={msg.id}>
      <div
        className={`bubble-assistant md thk-card${msg.status === 'streaming' ? ' streaming' : ''}`}
        onContextMenu={(e) => {
          e.preventDefault();
          openMenu(e.clientX, e.clientY);
        }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          pressTimer.current = setTimeout(() => openMenu(t.clientX, t.clientY), 500);
        }}
        onTouchMove={() => {
          if (pressTimer.current) clearTimeout(pressTimer.current);
        }}
        onTouchEnd={() => {
          if (pressTimer.current) clearTimeout(pressTimer.current);
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {msg.status === 'interrupted' && (
        <button className="chip-resume" onClick={() => store.resume(branchId, msg.id)}>
          已中断 · 点击继续
        </button>
      )}

      {/* 剧本方向胶囊：AI 建议的下一步，点即开分支（不进创建方式表单） */}
      {msg.status === 'done' &&
        msg.branches
          ?.filter((o) => o.trigger === 'message')
          .map((o) => (
            <button
              key={o.id}
              className="branch-chip"
              onClick={() => store.branchFrom(msg.id, o.id)}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden>
                <circle cx="6" cy="6" r="2.6" fill="currentColor" />
                <circle cx="18" cy="6" r="2.6" fill="currentColor" />
                <circle cx="12" cy="18" r="2.6" fill="currentColor" />
                <path
                  d="M6 8.6v2.4a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8.6M12 13v2.4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
              </svg>
              {o.label}
            </button>
          ))}

      {/* 底排动作（1.x 助手消息 footer：复制/朗读/分享/重试 + 右侧 Note/Pin）；
          分支按钮为 demo 统一分支入口（1.x 在长按菜单） */}
      {msg.status === 'done' && (
        <div className="msg-actions">
          <button className="thk-btn thk-btn-ghost msg-branch-btn" onClick={() => onOpenBranch(msg)}>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
              <circle cx="6" cy="6" r="2.6" fill="currentColor" />
              <circle cx="18" cy="6" r="2.6" fill="currentColor" />
              <circle cx="12" cy="18" r="2.6" fill="currentColor" />
              <path
                d="M6 8.6v2.4a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8.6M12 13v2.4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              />
            </svg>
            分支
          </button>

          <button
            className={`icon-action${copied ? ' copied' : ''}`}
            aria-label="复制"
            onClick={copyContent}
          >
            {copied ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <path d="M8.2 12.3l2.6 2.6 5-5.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
                <rect x="9" y="9" width="11" height="11" rx="2" />
                <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" strokeLinecap="round" />
              </svg>
            )}
          </button>

          {/* 朗读（1.x TTS 播放器/ADR-012；Demo 不接真 TTS） */}
          <button
            className="icon-action"
            aria-label="朗读"
            onClick={() => showToast('朗读：1.x 为 TTS 播放器（ADR-012）· Demo 占位')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
              <path d="M11 5.5 6.8 9H3.5v6h3.3L11 18.5v-13z" />
              <path d="M15 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.5 7.5 0 0 1 0 10.4" strokeLinecap="round" />
            </svg>
          </button>

          {/* 分享（1.x _showShareSheet 两个动作；Demo 占位） */}
          <button className="icon-action" aria-label="分享" onClick={() => setShareOpen(true)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 14.5V4M8.5 7.5 12 4l3.5 3.5" />
              <path d="M7 10.5H6A1.5 1.5 0 0 0 4.5 12v6A1.5 1.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 10.5h-1" />
            </svg>
          </button>

          {/* 重试：仅最后一条 AI 消息（1.x isLastAssistant → onRetry），真重播 */}
          {isLastAssistant && (
            <button
              className="icon-action"
              aria-label="重试"
              onClick={() => store.retryMessage(msg.id)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M1 4v6h6" />
                <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
              </svg>
            </button>
          )}

          <span className="msg-actions-spacer" />
          <button className="text-action note" onClick={saveToNote}>
            Note
          </button>
          <button className={`text-action pin${isPinned ? ' pinned' : ''}`} onClick={handlePin}>
            {isPinned ? 'Unpin' : 'Pin'}
          </button>
        </div>
      )}

      {/* 分享动作单（1.x CupertinoActionSheet 两项） */}
      {shareOpen && (
        <>
          <div className="scrim" onClick={() => setShareOpen(false)} />
          <div className="sheet">
            <div className="sheet-handle" />
            <div className="sheet-title">分享</div>
            <button
              className="sheet-option"
              onClick={() => {
                setShareOpen(false);
                showToast('渲染分享图片为 Demo 占位');
              }}
            >
              <span className="opt-label">分享当前对话</span>
              <span className="opt-desc">渲染为图片后调起系统分享</span>
            </button>
            <button
              className="sheet-option"
              onClick={() => {
                setShareOpen(false);
                showToast('渲染分享图片为 Demo 占位');
              }}
            >
              <span className="opt-label">分享整个聊天</span>
              <span className="opt-desc">包含全部消息的长图</span>
            </button>
          </div>
        </>
      )}

      {menu && (
        <>
          <div className="menu-scrim" onClick={() => setMenu(null)} />
          <div className="msg-menu" style={{ left: menu.x, top: menu.y }}>
            <button onClick={copyContent}>复制</button>
            <button
              onClick={() => {
                setMenu(null);
                onOpenBranch(msg);
              }}
            >
              分支
            </button>
            <button onClick={saveToNote}>Note</button>
            <button onClick={handlePin}>{isPinned ? 'Unpin' : 'Pin'}</button>
          </div>
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
