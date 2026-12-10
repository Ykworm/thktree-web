import type { ReactNode } from 'react';
import { store, useStore } from '../store';
import type { Tab } from '@thktree/core';

/** dots-ring（1.x accountTree 同形）：8 点圆环 */
const DotsRing = () => (
  <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <circle cx="19" cy="12" r="1.9" />
    <circle cx="16.95" cy="16.95" r="1.9" />
    <circle cx="12" cy="19" r="1.9" />
    <circle cx="7.05" cy="16.95" r="1.9" />
    <circle cx="5" cy="12" r="1.9" />
    <circle cx="7.05" cy="7.05" r="1.9" />
    <circle cx="12" cy="5" r="1.9" />
    <circle cx="16.95" cy="7.05" r="1.9" />
  </svg>
);

const Clipboard = () => (
  <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
    <rect x="5" y="4.5" width="14" height="16.5" rx="2.2" />
    <path d="M9 4.5V3.9A1.4 1.4 0 0 1 10.4 2.5h3.2A1.4 1.4 0 0 1 15 3.9v.6z" strokeLinejoin="round" />
    <path d="M8.5 10h7M8.5 14h7M8.5 17.5h4" strokeLinecap="round" />
  </svg>
);

const Gear = () => (
  <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
    <circle cx="12" cy="12" r="3.2" />
    <path
      d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.4 5.4l1.9 1.9M16.7 16.7l1.9 1.9M18.6 5.4l-1.9 1.9M7.3 16.7l-1.9 1.9"
      strokeLinecap="round"
    />
  </svg>
);

const Flask = () => (
  <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M10 3v6.2L4.6 18.4A2 2 0 0 0 6.4 21.5h11.2a2 2 0 0 0 1.8-3.1L14 9.2V3" />
    <path d="M8.5 3h7M7.4 14.5h9.2" />
  </svg>
);

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'themes', label: '主题', icon: <DotsRing /> },
  { id: 'notes', label: '笔记', icon: <Clipboard /> },
  { id: 'settings', label: '设置', icon: <Gear /> },
  { id: 'lab', label: 'Lab', icon: <Flask /> },
];

/**
 * 底部 tab（1.x _buildTabBar：图标25 + 标签10 + 激活态 20×3 accent 下划线；
 * active accent / inactive textTertiary；thk-glass 壳层）。
 * 注：1.x 为 搜索/主题/笔记/Lab 四 tab；demo 保留 主题/笔记/设置（见施工包备注）。
 */
export default function TabBar() {
  const s = useStore();
  return (
    <nav className="tab-bar thk-glass">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={`tab-item${s.activeTab === t.id ? ' active' : ''}`}
          onClick={() => store.selectTab(t.id)}
        >
          {t.icon}
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
