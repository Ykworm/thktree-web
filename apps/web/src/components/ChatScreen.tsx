import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  DEFAULT_MODEL,
  modelSubtitle,
  type BranchMode,
  type RuntimeMessage,
} from '@thktree/core';
import { store, useStore } from '../store';
import { clipStore } from '../clips';
import { Breadcrumb, NavBar } from './Navigation';
import MessageBubble from './MessageBubble';
import ConclusionCardView from './ConclusionCardView';
import Composer from './Composer';
import MoreMenu, { type MoreAction } from './MoreMenu';
import BranchModeSheet from './BranchModeSheet';
import ModelSelectorSheet from './ModelSelectorSheet';
import { MarkdownView, MergeSelectPanel, MyQuestionsSheet } from './ChatOverlays';

/** 聊天屏：消息流 + 统一分支表单（气泡/选区/··· 三入口）+ 结论卡 + 覆盖层 */
export default function ChatScreen() {
  const s = useStore();
  const branch = s.branches.find((b) => b.id === s.activeBranchId)!;
  const listRef = useRef<HTMLDivElement>(null);
  const [selBtn, setSelBtn] = useState<{
    x: number;
    y: number;
    messageId: string;
    text: string;
    below: boolean;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  // ··· 菜单 + 统一的「选择创建方式」表单（选区 / 气泡消息 / ··· 三入口，纯三模式）
  const [moreOpen, setMoreOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [modeSheet, setModeSheet] = useState<{
    selection?: string;
    sourceMessageId?: string;
  } | null>(null);
  const [overlay, setOverlay] = useState<'questions' | 'markdown' | 'merge' | null>(null);

  const lastMsg = branch.messages[branch.messages.length - 1];
  // 仅最后一条 AI 消息挂重试（1.x isLastAssistant → onRetry）
  const lastAssistantId = [...branch.messages].reverse().find((m) => m.role === 'assistant')?.id;

  // 贴底跟随：useLayoutEffect 在 paint 前同步滚，避免事后布局调整覆盖；
  // 流结束（done）无条件贴底——动作行/结论卡刚追加，必须可见；上翻阅读时不打扰。
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el || !lastMsg) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (nearBottom || lastMsg.status === 'done') {
      el.scrollTop = el.scrollHeight;
    }
  }, [lastMsg?.id, lastMsg?.content, lastMsg?.status, branch.id]);

  // 「跳回原消息」一次性指令
  useEffect(() => {
    if (!s.jump) return;
    const el = listRef.current?.querySelector(`[data-msg-id="${s.jump.messageId}"]`);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    store.clearJump();
  }, [s.jump]);

  // 划选 AI 文本 → 浮出「分支 / 存入」按钮（选文分支 + 碎片）
  const handleSelect = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      setSelBtn(null);
      return;
    }
    const text = sel.toString().trim();
    if (!text) {
      setSelBtn(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const node = range.commonAncestorContainer;
    const el =
      node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
    const anchor = el?.closest('[data-msg-id]');
    if (!anchor) {
      setSelBtn(null);
      return;
    }
    const messageId = anchor.getAttribute('data-msg-id')!;
    const msg = branch.messages.find((m) => m.id === messageId);
    // 任何 AI 消息都可选文分支：无专用选项时 store 走兜底剧本
    if (!msg || msg.role !== 'assistant') {
      setSelBtn(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    // 选区贴近顶部时按钮改放选区下方，避免被推出视口
    const below = rect.top < 132;
    setSelBtn({
      x: rect.left + rect.width / 2,
      y: below ? rect.bottom + 8 : rect.top - 8,
      messageId,
      text,
      below,
    });
  };

  // 监听挂在 document：在列表外松手（拖到输入框/空白处）也能检测到选区
  const handleSelectRef = useRef(handleSelect);
  handleSelectRef.current = handleSelect;
  useEffect(() => {
    const h = () => handleSelectRef.current();
    document.addEventListener('mouseup', h);
    document.addEventListener('touchend', h);
    return () => {
      document.removeEventListener('mouseup', h);
      document.removeEventListener('touchend', h);
    };
  }, []);

  const selectionBranch = () => {
    if (!selBtn) return;
    // 选区分支走1.x 的「选择创建方式」表单（带选区预览）
    setModeSheet({ selection: selBtn.text, sourceMessageId: selBtn.messageId });
    setSelBtn(null);
    window.getSelection()?.removeAllRanges();
  };

  // 存入碎片库（clips spec：选区 → 放入抽屉）
  const selectionToClips = () => {
    if (!selBtn) return;
    const isNew = clipStore.add(selBtn.text);
    setSelBtn(null);
    window.getSelection()?.removeAllRanges();
    setToast(isNew ? '已存入碎片' : '碎片已存在 · 已排到最前');
    setTimeout(() => setToast(null), 1600);
  };

  // ··· 菜单动作（1.x _showMoreActions 五项 + 结论汇合入口，颜色照 GridAction）
  const moreActions: MoreAction[] = [
    {
      id: 'branch',
      label: '分支',
      colorVar: 'var(--color-accent)',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <circle cx="6" cy="6" r="2.6" fill="currentColor" />
          <circle cx="18" cy="6" r="2.6" fill="currentColor" />
          <circle cx="12" cy="18" r="2.6" fill="currentColor" />
          <path d="M6 8.6v2.4a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8.6M12 13v2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      ),
      onClick: () => setModeSheet({}),
    },
    {
      id: 'markdown',
      label: '原始 Markdown',
      colorVar: 'var(--color-wave-teal)',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <path d="M6 3.5h7.5L18 8v12.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-17z" strokeLinejoin="round" />
          <path d="M13.5 3.5V8H18" strokeLinejoin="round" />
          <path d="M8.5 12.5h7M8.5 16h5" strokeLinecap="round" />
        </svg>
      ),
      onClick: () => setOverlay('markdown'),
    },
    {
      id: 'viewTree',
      label: '查看整棵树',
      colorVar: 'var(--color-accent)',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="19" cy="12" r="1.9" />
          <circle cx="16.95" cy="16.95" r="1.9" />
          <circle cx="12" cy="19" r="1.9" />
          <circle cx="7.05" cy="16.95" r="1.9" />
          <circle cx="5" cy="12" r="1.9" />
          <circle cx="7.05" cy="7.05" r="1.9" />
          <circle cx="12" cy="5" r="1.9" />
          <circle cx="16.95" cy="7.05" r="1.9" />
        </svg>
      ),
      onClick: () => store.goTo('fullTree'),
    },
    {
      id: 'questions',
      label: '本次发言',
      colorVar: 'var(--color-wave-orange)',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <path d="M21 12a8 8 0 0 1-8 8H4l1.7-3.4A8 8 0 1 1 21 12z" strokeLinejoin="round" />
        </svg>
      ),
      onClick: () => setOverlay('questions'),
    },
    {
      id: 'merge',
      label: '合并 & 创建新 Chat',
      colorVar: 'var(--color-palette-plum)',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <rect x="4" y="4" width="11" height="11" rx="2.5" />
          <rect x="9.5" y="9.5" width="11" height="11" rx="2.5" />
        </svg>
      ),
      onClick: () => setOverlay('merge'),
    },
    // 结论卡汇合（PD 4.2）：仅带 mergeScript 的主题显示（防死点）
    ...(store.tree.mergeScript?.length
      ? [
          {
            id: 'conclusionMerge',
            label: '回到主问题',
            colorVar: 'var(--color-palette-gold)',
            icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 6c3.5 0 5 6 8 6M20 6c-3.5 0-5 6-8 6M12 12v6M9 15l3 3 3-3" />
              </svg>
            ),
            onClick: () => store.goTo('merge'),
          },
        ]
      : []),
  ];

  // 气泡「分支」→ 统一创建方式表单（纯三模式）
  const openBranchSheet = (msg: RuntimeMessage) => {
    setModeSheet({ sourceMessageId: msg.id });
  };

  const confirmMode = (mode: BranchMode) => {
    const ms = modeSheet;
    setModeSheet(null);
    if (!ms) return;
    store.createBranchByMode(mode, {
      selection: ms.selection,
      sourceMessageId: ms.sourceMessageId,
    });
  };

  return (
    <div className={`screen nav-${s.navDir}`} key={branch.id}>
      <NavBar
        title={branch.label}
        onBack={() => {
          // 1.x：chat 返回 = pop 回上一个 chat 页；到根后才去主题详情
          if (!store.popBranch()) store.goTo('themeDetail');
        }}
        subtitle={modelSubtitle(branch.model ?? DEFAULT_MODEL)}
        onTitleTap={() => {
          // 1.x：点标题区弹模型面板；流式中禁用
          if (s.streaming) {
            setToast('流式中不可切换模型');
            setTimeout(() => setToast(null), 1600);
            return;
          }
          setModelOpen(true);
        }}
        right={
          <button className="nav-more" aria-label="更多" onClick={() => setMoreOpen(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <circle cx="5" cy="12" r="1.9" />
              <circle cx="12" cy="12" r="1.9" />
              <circle cx="19" cy="12" r="1.9" />
            </svg>
          </button>
        }
      />
      <Breadcrumb />

      <div className="chat-list" ref={listRef}>
        {branch.messages.map((m) => (
          <div key={m.id}>
            <MessageBubble
              branchId={branch.id}
              msg={m}
              isLastAssistant={m.id === lastAssistantId}
              onOpenBranch={openBranchSheet}
            />
            {branch.conclusion?.originMessageId === m.id && (
              <ConclusionCardView
                card={branch.conclusion}
                onConfirm={(draft) => store.confirmConclusion(branch.id, draft)}
                // 聊天页里「来源」= 回到本分支的分叉消息（跳卡片宿主是自跳，无意义）
                onJump={
                  branch.originMessageId
                    ? () => store.jumpToMessage(branch.id, branch.originMessageId!)
                    : undefined
                }
              />
            )}
          </div>
        ))}
      </div>

      {selBtn && (
        <div
          className={`sel-actions${selBtn.below ? ' below' : ''}`}
          style={{ left: selBtn.x, top: selBtn.y }}
        >
          <button
            className="sel-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={selectionBranch}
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
            分支
          </button>
          <button
            className="sel-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={selectionToClips}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="4" y="4" width="16" height="7" rx="1.6" />
              <rect x="4" y="13" width="16" height="7" rx="1.6" />
            </svg>
            存入
          </button>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}

      <div className="chat-bottom">
        <Composer />
      </div>

      {/* ··· 更多菜单（1.x 五项 + 结论汇合） */}
      {moreOpen && <MoreMenu actions={moreActions} onClose={() => setMoreOpen(false)} />}

      {/* 选择创建方式：纯三模式（总结后 / 原始上下文 / 空白） */}
      {modeSheet && (
        <BranchModeSheet
          selection={modeSheet.selection}
          onCancel={() => {
            setModeSheet(null);
            window.getSelection()?.removeAllRanges();
          }}
          onConfirm={confirmMode}
        />
      )}

      {/* 本次发言 */}
      {overlay === 'questions' && (
        <MyQuestionsSheet
          messages={branch.messages}
          onJump={(msgId) => {
            store.jumpToMessage(branch.id, msgId);
            setOverlay(null);
          }}
          onClose={() => setOverlay(null)}
        />
      )}

      {/* 原始 Markdown */}
      {overlay === 'markdown' && (
        <MarkdownView messages={branch.messages} onClose={() => setOverlay(null)} />
      )}

      {/* 合并 & 创建新 Chat */}
      {overlay === 'merge' && (
        <MergeSelectPanel
          branches={s.branches}
          activeBranchId={s.activeBranchId}
          onCreate={(ids, title) => {
            store.mergeBranches(ids, title);
            setOverlay(null);
          }}
          onClose={() => setOverlay(null)}
        />
      )}

      {/* 模型选择面板（1.x：点标题区弹出） */}
      {modelOpen && (
        <ModelSelectorSheet
          current={branch.model ?? DEFAULT_MODEL}
          onSelect={(m) => {
            store.setModel(m);
            setModelOpen(false);
          }}
          onClose={() => setModelOpen(false)}
        />
      )}
    </div>
  );
}
