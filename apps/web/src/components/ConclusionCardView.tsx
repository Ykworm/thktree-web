import { useState } from 'react';
import type { ConclusionCard, ConclusionDraft } from '@thktree/core';

interface Props {
  card: ConclusionCard;
  onConfirm: (draft: ConclusionDraft) => void;
  /** 跳回来源消息（依据可追溯，PD 4.2 硬性要求） */
  onJump?: () => void;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="cc-field">
      <span>{label}</span>
      <p>{value}</p>
    </div>
  );
}

/** 结论卡：AI 草稿（可编辑）→ 用户确认（只读 + 已确认徽标） */
export default function ConclusionCardView({ card, onConfirm, onJump }: Props) {
  const [draft, setDraft] = useState<ConclusionDraft>({
    conclusion: card.conclusion,
    basis: card.basis,
    openQuestions: card.openQuestions,
  });

  if (card.confirmed) {
    return (
      <div className="conclusion-card">
        <div className="cc-head">
          <span className="cc-title">结论卡</span>
          <span className="cc-badge badge-confirmed">已确认</span>
          {onJump && (
            <button className="cc-jump" onClick={onJump}>
              来源 ↗
            </button>
          )}
        </div>
        <Field label="结论" value={card.conclusion} />
        <Field label="依据" value={card.basis} />
        <Field label="未决问题" value={card.openQuestions} />
      </div>
    );
  }

  return (
    <div className="conclusion-card">
      <div className="cc-head">
        <span className="cc-title">结论卡</span>
        <span className="cc-badge badge-draft">AI 草稿 · 待确认</span>
      </div>
      <label className="cc-field">
        <span>结论</span>
        <textarea
          rows={2}
          value={draft.conclusion}
          onChange={(e) => setDraft({ ...draft, conclusion: e.target.value })}
        />
      </label>
      <label className="cc-field">
        <span>依据</span>
        <textarea
          rows={2}
          value={draft.basis}
          onChange={(e) => setDraft({ ...draft, basis: e.target.value })}
        />
      </label>
      <label className="cc-field">
        <span>未决问题</span>
        <textarea
          rows={2}
          value={draft.openQuestions}
          onChange={(e) => setDraft({ ...draft, openQuestions: e.target.value })}
        />
      </label>
      <button className="thk-btn thk-btn-gold cc-confirm" onClick={() => onConfirm(draft)}>
        确认结论
      </button>
    </div>
  );
}
