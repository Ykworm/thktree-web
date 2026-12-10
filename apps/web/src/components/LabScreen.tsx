import { useState, type CSSProperties } from 'react';
import { extractKeywords } from '@thktree/core';
import { store, useStore } from '../store';
import { NavBar } from './Navigation';

type LabView = 'home' | 'keyword' | 'summary' | 'collision';

/**
 * 实验室（1.x LabPlaceholderScreen 结构推理复刻）：
 * 冷银灰「实验场」首页（hero + 白色功能卡）→ 点卡进子实验页。
 * - 关键词排行榜：真·前端关键词抽取（keywordRanking）
 * - 输入总结 / 思维碰撞：占位页（1.x 亦为候选/占位子功能）
 */
export default function LabScreen() {
  const [view, setView] = useState<LabView>('home');

  if (view === 'keyword') return <KeywordRanking onBack={() => setView('home')} />;
  if (view === 'summary')
    return (
      <PlaceholderSub
        title="输入总结"
        desc="回顾你最近的输入脉络"
        note="1.x 子实验（user_input_summary）：对用户输入做 LLM 结构化摘要。Demo 占位。"
        onBack={() => setView('home')}
      />
    );
  if (view === 'collision')
    return (
      <PlaceholderSub
        title="思维碰撞"
        desc="跨主题知识的意外连接"
        note="1.x 子实验（thinking_collision）：跨主题观点对撞找盲区。Demo 占位。"
        onBack={() => setView('home')}
      />
    );

  return (
    <div className="screen lab-home">
      {/* hero（1.x：冷灰底 + 顶图；demo 用同调性渐变代替资源图） */}
      <div className="lab-hero">
        <div className="lab-hero-title">LAB</div>
        <div className="lab-hero-sub">实验场 · 新功能与高级工具的试用入口</div>
      </div>

      {/* 功能卡（1.x _FeatureCard：白卡 + 左色条 + 图标井 + 标题/描述 + chevron） */}
      <div className="lab-cards">
        <button className="feature-card" onClick={() => setView('keyword')}>
          <span className="feature-bar" style={{ background: 'var(--color-lab-accent-blue)' }} />
          <span className="feature-well" style={{ '--ac': 'var(--color-lab-accent-blue)' } as CSSProperties}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6" />
              <path d="M14 3l5 5v3" />
              <circle cx="16.5" cy="16.5" r="3.5" />
              <path d="M19.2 19.2 22 22" />
            </svg>
          </span>
          <span className="feature-text">
            <span className="feature-title">关键词排行榜</span>
            <span className="feature-desc">回顾最近的思考脉络</span>
          </span>
          <svg className="feature-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>

        <button className="feature-card" onClick={() => setView('summary')}>
          <span className="feature-bar" style={{ background: 'var(--color-lab-accent-orange)' }} />
          <span className="feature-well" style={{ '--ac': 'var(--color-lab-accent-orange)' } as CSSProperties}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5M8.5 12.5h7M8.5 16h5" />
            </svg>
          </span>
          <span className="feature-text">
            <span className="feature-title">输入总结</span>
            <span className="feature-desc">回顾你最近的输入脉络</span>
          </span>
          <svg className="feature-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>

        <button className="feature-card" onClick={() => setView('collision')}>
          <span className="feature-bar" style={{ background: 'var(--color-lab-accent-purple)' }} />
          <span className="feature-well" style={{ '--ac': 'var(--color-lab-accent-purple)' } as CSSProperties}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />
            </svg>
          </span>
          <span className="feature-text">
            <span className="feature-title">思维碰撞</span>
            <span className="feature-desc">跨主题知识的意外连接</span>
          </span>
          <svg className="feature-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** 关键词排行榜子实验（原 Lab 内容归位到此） */
function KeywordRanking({ onBack }: { onBack: () => void }) {
  const s = useStore();
  const themes = store.allThemes;
  const [themeId, setThemeId] = useState(s.activeThemeId || themes[0]?.id || '');
  const [status, setStatus] = useState<'idle' | 'running' | 'done'>('idle');
  const [keywords, setKeywords] = useState<{ word: string; count: number }[]>([]);

  const analyze = () => {
    setStatus('running');
    setTimeout(() => {
      setKeywords(extractKeywords(store.keywordSourceTexts(themeId), 12));
      setStatus('done');
    }, 400);
  };

  const themeTitle = themes.find((t) => t.id === themeId)?.title ?? '—';

  return (
    <div className="screen lab-home">
      <NavBar title="关键词排行榜" onBack={onBack} />
      <div className="lab-scroll">
        <div className="settings-group">
          <div className="settings-label">分析对象</div>
          <div className="settings-card thk-card">
            <div className="settings-row">
              <div className="segmented lab-theme-pick">
                {themes.map((t) => (
                  <button
                    key={t.id}
                    className={`seg${themeId === t.id ? ' active' : ''}`}
                    onClick={() => {
                      setThemeId(t.id);
                      setStatus('idle');
                      setKeywords([]);
                    }}
                  >
                    {t.title}
                  </button>
                ))}
              </div>
            </div>
            <div className="settings-row bordered">
              <div className="settings-row-main">
                <span>状态</span>
                <span className="settings-note">
                  {status === 'idle'
                    ? `点击「分析」抽取「${themeTitle}」的高频关键词`
                    : status === 'running'
                      ? '分析中...'
                      : `分析完成 · ${keywords.length} 个关键词`}
                </span>
              </div>
              <button
                className="thk-btn thk-btn-accent lab-run"
                disabled={status === 'running'}
                onClick={analyze}
              >
                分析
              </button>
            </div>
          </div>
        </div>

        {status === 'done' && keywords.length > 0 && (
          <div className="lab-results">
            {keywords.map((k, i) => (
              <span key={k.word} className="lab-chip">
                <em>{i + 1}</em>
                {k.word}
                <b>{k.count}</b>
              </span>
            ))}
          </div>
        )}
        {status === 'done' && keywords.length === 0 && (
          <p className="lab-hint">暂无关键词——该主题的会话还是空的。</p>
        )}
        <p className="lab-hint">
          Demo 版为前端频次统计（CJK 二元组 + 英文词）；1.x 版走 LLM 抽取。
        </p>
      </div>
    </div>
  );
}

/** 占位子实验页 */
function PlaceholderSub({
  title,
  desc,
  note,
  onBack,
}: {
  title: string;
  desc: string;
  note: string;
  onBack: () => void;
}) {
  return (
    <div className="screen lab-home">
      <NavBar title={title} onBack={onBack} />
      <div className="lab-scroll">
        <div className="lab-placeholder-card">
          <span className="cc-badge badge-draft">Demo 占位</span>
          <h2>{title}</h2>
          <p className="lab-placeholder-desc">{desc}</p>
          <p className="lab-placeholder-note">{note}</p>
        </div>
      </div>
    </div>
  );
}
