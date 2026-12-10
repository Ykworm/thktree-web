import { marked } from 'marked';
import { orderedBranches } from '@thktree/core';
import { store, useStore } from '../store';
import { NavBar } from './Navigation';
import ConclusionCardView from './ConclusionCardView';

/**
 * 回到主问题（PD 4.2）：汇集各分支结论 → 汇合分析（冲突/缺口）→ 最终结论卡 → 写回。
 * 硬性要求落地：保留来源（来源 ↗）、区分已确认与 AI 推测（徽标 + 默认排除）、允许不带入（开关）。
 */
export default function MergeScreen() {
  const s = useStore();
  const m = s.merge;
  const withCard = orderedBranches(s.branches).filter((b) => b.conclusion);
  const includedCount = withCard.filter(
    (b) => b.conclusion!.confirmed && !m.excludedBranchIds.includes(b.id),
  ).length;
  const draftCount = withCard.filter(
    (b) => !b.conclusion!.confirmed && m.includeDraftIds.includes(b.id),
  ).length;

  const showStream = m.content.length > 0;

  return (
    <div className="screen">
      <NavBar title="回到主问题" onBack={() => store.goTo('chat')} />
      <div className="merge-scroll">
        <div className="merge-summary">
          已纳入 <b>{includedCount}</b> 个分支的已确认结论
          {draftCount > 0 && <>，另带入 {draftCount} 个 AI 草稿作为推测</>}
          {m.stage === 'written' && <> · 已写回主问题</>}
        </div>

        {withCard.map((b) => {
          const c = b.conclusion!;
          const excluded = m.excludedBranchIds.includes(b.id);
          const draftIn = m.includeDraftIds.includes(b.id);
          const included = c.confirmed ? !excluded : draftIn;
          return (
            <div key={b.id} className={`merge-card${included ? '' : ' muted'}`}>
              <div className="mc-head">
                <span className="mc-label">{b.label}</span>
                <span className={`cc-badge ${c.confirmed ? 'badge-confirmed' : 'badge-draft'}`}>
                  {c.confirmed ? '已确认' : 'AI 草稿 · 未确认'}
                </span>
              </div>
              <p className="mc-conclusion">{c.conclusion}</p>
              <div className="mc-actions">
                {c.originMessageId !== 'merge_final' && (
                  <button
                    className="cc-jump"
                    onClick={() => store.jumpToMessage(b.id, c.originMessageId)}
                  >
                    来源 ↗
                  </button>
                )}
                {c.confirmed ? (
                  <button className="mc-toggle" onClick={() => store.toggleExcludeBranch(b.id)}>
                    {excluded ? '带入汇合' : '不带入'}
                  </button>
                ) : (
                  <button className="mc-toggle" onClick={() => store.toggleIncludeDraft(b.id)}>
                    {draftIn ? '移出汇合' : '作为推测带入'}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {m.stage === 'idle' && (
          <button className="thk-btn thk-btn-gold merge-cta" onClick={() => store.startMerge()}>
            开始汇合 · 汇集各分支已确认结论
          </button>
        )}

        {showStream && (
          <div
            className={`merge-stream thk-card md${m.stage === 'streaming' ? ' streaming' : ''}`}
            dangerouslySetInnerHTML={{ __html: marked.parse(m.content) as string }}
          />
        )}

        {m.stage === 'paused' && !m.stepComplete && (
          <button className="thk-btn thk-btn-accent merge-cta" onClick={() => store.resumeMerge()}>
            继续汇合分析
          </button>
        )}
        {m.stage === 'paused' && m.stepComplete && m.step === 0 && (
          <button className="thk-btn thk-btn-accent merge-cta" onClick={() => store.nextMergeStep()}>
            继续 · 给出最终结论
          </button>
        )}
        {m.stage === 'paused' && !m.stepComplete && m.step === 1 && (
          <button className="thk-btn thk-btn-accent merge-cta" onClick={() => store.resumeMerge()}>
            继续 · 最终结论
          </button>
        )}

        {m.stage === 'done' && m.card && (
          <ConclusionCardView card={m.card} onConfirm={(d) => store.confirmMergeCard(d)} />
        )}

        {(m.stage === 'done' || m.stage === 'written') && (
          <button
            className="thk-btn thk-btn-accent merge-cta"
            onClick={() => store.writeBackMerge()}
            disabled={m.stage === 'written'}
          >
            {m.stage === 'written' ? '✓ 已写回主问题' : '写回主问题'}
          </button>
        )}
      </div>
    </div>
  );
}
