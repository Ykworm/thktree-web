import { useState } from 'react';
import { NavBar } from './Navigation';

type Theme = 'light' | 'dark';

const THEME_KEY = 'thktree_theme';
const THEME_COLOR: Record<Theme, string> = { light: '#FAF9F6', dark: '#020617' };

/** 应用外观（main.tsx 启动时也会执行一次，防闪烁） */
export function applyTheme(theme: Theme): void {
  if (theme === 'dark') document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  localStorage.setItem(THEME_KEY, theme);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLOR[theme]);
}

export function initialTheme(): Theme {
  return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
}

const PROVIDERS = [
  { name: 'OpenAI-compatible', note: '直连或经 proxy（GPT / DeepSeek 等）' },
  { name: 'Anthropic', note: 'CORS 允许，直连' },
  { name: 'Gemini', note: 'CORS 允许，直连' },
];

export default function SettingsScreen() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  return (
    <div className="screen">
      <NavBar title="设置" />
      <div className="settings-scroll">
        <div className="settings-group">
          <div className="settings-label">外观</div>
          <div className="settings-card thk-card">
            <div className="settings-row">
              <span>主题模式</span>
              <div className="segmented">
                {(['light', 'dark'] as Theme[]).map((t) => (
                  <button
                    key={t}
                    className={`seg${theme === t ? ' active' : ''}`}
                    onClick={() => {
                      setTheme(t);
                      applyTheme(t);
                    }}
                  >
                    {t === 'light' ? '浅色' : '深色'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="settings-group">
          <div className="settings-label">模型（Demo 占位）</div>
          <div className="settings-card thk-card">
            {PROVIDERS.map((p, i) => (
              <div key={p.name} className={`settings-row${i > 0 ? ' bordered' : ''}`}>
                <div className="settings-row-main">
                  <span>{p.name}</span>
                  <span className="settings-note">{p.note}</span>
                </div>
                <span className="cc-badge badge-draft">Demo</span>
              </div>
            ))}
          </div>
        </div>

        <div className="settings-group">
          <div className="settings-label">关于</div>
          <div className="settings-card thk-card">
            <div className="settings-row">
              <div className="settings-row-main">
                <span>ThkTree · 分支式研究</span>
                <span className="settings-note">
                  本地优先的分支式 AI 研究工作台——demo 版本 v0.1.0
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
