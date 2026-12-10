// Demo 模型注册表（1.x llm_providers 的展示层；演示用静态清单）。
// 命名取自 ThkTree 落地页/截图出现过的真实型号。

export interface DemoModel {
  id: string;
  name: string;
}

export interface DemoProvider {
  id: string;
  name: string;
  models: DemoModel[];
}

export const DEMO_PROVIDERS: DemoProvider[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    models: [
      { id: 'deepseek-v4-flash', name: 'deepseek-v4-flash' },
      { id: 'deepseek-v4-pro', name: 'deepseek-v4-pro' },
    ],
  },
  { id: 'openai', name: 'OpenAI', models: [{ id: 'gpt-5.6-sol', name: 'GPT-5.6 Sol' }] },
  { id: 'anthropic', name: 'Anthropic', models: [{ id: 'claude-opus-5', name: 'Claude Opus 5' }] },
  { id: 'gemini', name: 'Gemini', models: [{ id: 'gemini-3.1-pro', name: 'Gemini 3.1 Pro' }] },
  { id: 'grok', name: 'Grok', models: [{ id: 'grok-4.6', name: 'Grok 4.6' }] },
];

export interface SelectedModel {
  id: string;
  provider: string;
}

/** 未指定时的默认（1.x：chat 未配模型 → 全局默认 fallback 的 demo 对应） */
export const DEFAULT_MODEL: SelectedModel = {
  id: 'deepseek-v4-flash',
  provider: 'DeepSeek',
};

/** 导航副标题文案：「modelId · Provider」（1.x _resolveModelSubtitle 同形） */
export const modelSubtitle = (m: SelectedModel): string => `${m.id} · ${m.provider}`;
