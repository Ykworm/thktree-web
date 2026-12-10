import { useState } from 'react';
import { DEMO_PROVIDERS, type SelectedModel } from '@thktree/core';

/**
 * 模型选择面板（1.x showModelSelectorSheet / model_selector_panel）：
 * 固定高度白卡贴底 + 搜索过滤 + 按 Provider 分组的模型行（当前项打勾）。
 */
export default function ModelSelectorSheet({
  current,
  onSelect,
  onClose,
}: {
  current: SelectedModel;
  onSelect: (m: SelectedModel) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const groups = DEMO_PROVIDERS.map((p) => ({
    provider: p,
    models: q
      ? p.models.filter(
          (m) => m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q),
        )
      : p.models,
  })).filter(
    (g) => g.models.length > 0 || (!q || g.provider.name.toLowerCase().includes(q)),
  );

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet model-sheet">
        <div className="sheet-handle" />
        <div className="mode-title">选择模型</div>
        <div className="model-search">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M16.5 16.5 21 21" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索模型或提供商"
          />
        </div>
        <div className="model-list">
          {groups.map((g) => (
            <div key={g.provider.id} className="model-group">
              <div className="model-group-title">{g.provider.name}</div>
              {g.models.map((m) => {
                const active = current.id === m.id && current.provider === g.provider.name;
                return (
                  <button
                    key={m.id}
                    className={`model-row${active ? ' on' : ''}`}
                    onClick={() => onSelect({ id: m.id, provider: g.provider.name })}
                  >
                    <span>{m.name}</span>
                    {active && (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M5 12.5l5 5 9-11" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
          {groups.length === 0 && <p className="clips-empty">没有匹配的模型</p>}
        </div>
      </div>
    </>
  );
}
