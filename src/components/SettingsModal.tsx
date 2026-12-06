import { useState } from 'react';
import { CheckCircle2, Circle, Cpu, KeyRound, X } from 'lucide-react';
import type {
  AIProviderId,
  AIProviderStatus,
  AIRequestConfig,
  Language,
} from '../game/types.js';
import { UI_TEXT, tLoc } from '../i18n/translations.js';
import { setArtLook, useArtLook, useVisualTheme, type ArtLook } from '../utils/artLook.js';
import {
  applyMotionPreference,
  loadMotionPreference,
  type MotionPreference,
} from '../utils/motion.js';
import { setComfort, useComfort } from '../utils/comfort.js';
import { getAutoTier, setQualityChoice, useQualityChoice, useQualityTier, type QualityChoice } from '../utils/quality.js';
import { setSceneFx, useSceneFx } from '../utils/sceneFx.js';

import { VisualThemeSwitch } from './ui/VisualThemeSwitch.js';

const MOTION_OPTIONS: Array<{ id: MotionPreference; en: string; zh: string }> = [
  { id: 'system', en: 'Follow system', zh: '跟随系统' },
  { id: 'reduced', en: 'Reduced', zh: '减弱' },
  { id: 'full', en: 'Full', zh: '完整' },
];

const LOOK_OPTIONS: Array<{ id: ArtLook; en: string; zh: string }> = [
  { id: 'myth', en: 'Dark myth', zh: '玄暗神话' },
  { id: 'classic', en: 'Classic ink', zh: '经典水墨' },
];

const QUALITY_OPTIONS: Array<{ id: QualityChoice; en: string; zh: string }> = [
  { id: 'auto', en: 'Auto', zh: '自动' },
  { id: 'low', en: 'Low', zh: '低' },
  { id: 'medium', en: 'Medium', zh: '中' },
  { id: 'high', en: 'High', zh: '高' },
];
const TIER_NAME: Record<string, { en: string; zh: string }> = {
  low: { en: 'Low', zh: '低' },
  medium: { en: 'Medium', zh: '中' },
  high: { en: 'High', zh: '高' },
};

interface SettingsModalProps {
  lang: Language;
  providers: AIProviderStatus[];
  currentConfig: AIRequestConfig;
  onSave: (config: AIRequestConfig) => void;
  onClose: () => void;
}

export function SettingsModal({
  lang,
  providers,
  currentConfig,
  onSave,
  onClose,
}: SettingsModalProps) {
  const [provider, setProvider] = useState<AIProviderId>(currentConfig.provider);
  const [model, setModel] = useState(currentConfig.model || '');
  const [apiKey, setApiKey] = useState(currentConfig.apiKey || '');
  const [baseUrl, setBaseUrl] = useState(currentConfig.baseUrl || '');
  const [motion, setMotion] = useState<MotionPreference>(() => loadMotionPreference());
  const look = useArtLook();
  const theme = useVisualTheme();
  const quality = useQualityChoice();
  const tier = useQualityTier();
  const comfort = useComfort();
  const sceneFx = useSceneFx();

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="game-settings-title" className="ink-panel gold-border-glow rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-[#d4a853]" />
            <h2 id="game-settings-title" className="font-display text-lg font-bold text-[#f7efe0]">
              {lang === 'zh' ? '游戏设置' : 'Game settings'}
            </h2>
          </div>
          <button onClick={onClose} aria-label={lang === 'zh' ? '关闭设置' : 'Close settings'} className="text-[#9ea3ae] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#b8b2a2] leading-relaxed">
          {tLoc(UI_TEXT.providerSettingsDesc, lang)}
        </p>

        <section>
          <h3 className="text-xs font-semibold text-slate-100 mb-2">{lang === 'zh' ? '视觉主题' : 'Visual theme'}</h3>
          <VisualThemeSwitch lang={lang} showArt />
        </section>

        {/* Server Detected Providers */}
        <div className="grid grid-cols-2 gap-2">
          {providers.map((p) => (
            <div
              key={p.id}
              className="rounded-xl bg-[#12100d]/85 border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#f5ecd7] truncate">{p.name}</div>
                <div className="text-[10px] text-[#8b92a1] truncate">{p.model}</div>
              </div>
              {p.configured ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-white/20 shrink-0" />
              )}
            </div>
          ))}
        </div>

        {/* Provider Selector */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#d4a853] mb-1">
              {tLoc(UI_TEXT.activeProvider, lang)}
            </label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as AIProviderId)}
              className="w-full rounded-xl bg-[#12100d] border border-white/15 px-3 py-2 text-sm text-[#f5ecd7] focus:outline-none focus:border-[#d4a853]"
            >
              <option value="auto">
                {lang === 'zh' ? 'Auto（自动检测已配置 LLM，无密钥时自动回退）' : 'Auto (First configured LLM → Heuristic fallback)'}
              </option>
              <option value="gemini">Google Gemini (gemini-4-hydrogen)</option>
              <option value="openai">OpenAI / Compatible (Ollama, DeepSeek, etc.)</option>
              <option value="anthropic">Anthropic Claude</option>
              <option value="heuristic">
                {lang === 'zh' ? '内置规则战术 AI（无需 API Key）' : 'Built-in Tactical AI (Offline, No API Key)'}
              </option>
            </select>
          </div>

          {provider !== 'heuristic' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#cfc7b4] mb-1">
                  {tLoc(UI_TEXT.modelOverride, lang)}
                </label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={
                    provider === 'gemini'
                      ? 'gemini-4-hydrogen'
                      : provider === 'anthropic'
                        ? 'claude-sonnet-4-20250514'
                        : 'gpt-4o-mini'
                  }
                  className="w-full rounded-xl bg-[#12100d] border border-white/15 px-3 py-2 text-xs text-[#f5ecd7] placeholder:text-[#667085] focus:outline-none focus:border-[#d4a853]"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#cfc7b4] mb-1">
                  <KeyRound className="w-3.5 h-3.5 text-[#d4a853]" />
                  <span>{tLoc(UI_TEXT.sessionApiKey, lang)}</span>
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-... / AIza..."
                  className="w-full rounded-xl bg-[#12100d] border border-white/15 px-3 py-2 text-xs text-[#f5ecd7] placeholder:text-[#667085] focus:outline-none focus:border-[#d4a853]"
                />
              </div>

              {provider === 'openai' && (
                <div>
                  <label className="block text-xs font-semibold text-[#cfc7b4] mb-1">
                    {tLoc(UI_TEXT.openaiBaseUrl, lang)}
                  </label>
                  <input
                    type="text"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://api.openai.com/v1 or http://localhost:11434/v1"
                    className="w-full rounded-xl bg-[#12100d] border border-white/15 px-3 py-2 text-xs text-[#f5ecd7] placeholder:text-[#667085] focus:outline-none focus:border-[#d4a853]"
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Motion: quick by default, and always possible to turn down */}
        <div className="border-t border-white/10 pt-4">
          <div className="text-xs font-semibold text-[#f5ecd7] mb-1">
            {lang === 'zh' ? '界面动效' : 'Interface motion'}
          </div>
          <p className="text-[11px] text-[#b8b2a2] mb-2">
            {lang === 'zh'
              ? '减弱后将关闭过场、印章与数字滚动等装饰性动画。'
              : 'Reduced turns off banners, stamps, count-ups and other decorative animation.'}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {MOTION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMotion(opt.id);
                  applyMotionPreference(opt.id);
                }}
                className={`py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                  motion === opt.id
                    ? 'border-amber-300 bg-amber-400/15 text-amber-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {lang === 'zh' ? opt.zh : opt.en}
              </button>
            ))}
          </div>
        </div>

        {theme === 'classic' && <div className="border-t border-white/10 pt-4">
          <div className="text-xs font-semibold text-[#f5ecd7] mb-1">
            {lang === 'zh' ? '经典配色' : 'Classic palette'}
          </div>
          <p className="text-[11px] text-[#b8b2a2] mb-2">
            {lang === 'zh'
              ? '玄暗神话：低调光影、冷雾、乌铁与火光。经典水墨：暖色夕照与青绿设色。'
              : 'Dark myth: low light, cold mist, black iron and firelight. Classic ink: warm sunsets and blue-green pigments.'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {LOOK_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={look === opt.id}
                onClick={() => setArtLook(opt.id)}
                className={`py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                  look === opt.id
                    ? 'border-amber-300 bg-amber-400/15 text-amber-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {lang === 'zh' ? opt.zh : opt.en}
              </button>
            ))}
          </div>
        </div>}

        {/* Battle comfort: screen shake and flashes each have their own switch */}
        <div className="border-t border-white/10 pt-4">
          <div className="text-xs font-semibold text-[#f5ecd7] mb-1">
            {lang === 'zh' ? '战斗特效' : 'Battle effects'}
          </div>
          <p className="text-[11px] text-[#b8b2a2] mb-2">
            {lang === 'zh'
              ? '镜头震动与强光闪烁可分别关闭；关闭后战斗照常进行。'
              : 'Screen shake and bright flashes can each be turned off; battles play the same without them.'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { key: 'shake', en: 'Screen shake', zh: '镜头震动' },
                { key: 'flash', en: 'Flashes', zh: '强光闪烁' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="switch"
                aria-checked={comfort[opt.key]}
                onClick={() => setComfort({ [opt.key]: !comfort[opt.key] })}
                className={`py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                  comfort[opt.key]
                    ? 'border-amber-300 bg-amber-400/15 text-amber-100'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                {lang === 'zh' ? opt.zh : opt.en}
                {' · '}
                {comfort[opt.key] ? (lang === 'zh' ? '开' : 'On') : lang === 'zh' ? '关' : 'Off'}
              </button>
            ))}
          </div>
        </div>

        {/* Lens and brush: depth of field, the painted sun's glow and ink outlines in the 3D scenes */}
        <div className="border-t border-white/10 pt-4">
          <div className="text-xs font-semibold text-[#f5ecd7] mb-1">
            {lang === 'zh' ? '镜头与笔墨' : 'Lens and brush'}
          </div>
          <p className="text-[11px] text-[#b8b2a2] mb-2">
            {lang === 'zh'
              ? '景深让镜头聚焦于武将与眼前的城池；日晕是画中落日的光；水墨描边为人物勾勒轮廓。'
              : 'Depth of field keeps the lens on the generals and the ground in view; sun glow is the light of the painted sun; ink outlines brush round the figures.'}
            {tier === 'low' &&
              (lang === 'zh' ? '“低”画质下不显示景深与日晕。' : ' Low quality leaves out depth of field and sun glow.')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { key: 'dof', en: 'Depth of field', zh: '景深' },
                { key: 'rays', en: 'Sun glow', zh: '日晕' },
                { key: 'ink', en: 'Ink outlines', zh: '水墨描边' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="switch"
                aria-checked={sceneFx[opt.key]}
                onClick={() => setSceneFx({ [opt.key]: !sceneFx[opt.key] })}
                className={`py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                  sceneFx[opt.key]
                    ? 'border-amber-300 bg-amber-400/15 text-amber-100'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                {lang === 'zh' ? opt.zh : opt.en}
                {' · '}
                {sceneFx[opt.key] ? (lang === 'zh' ? '开' : 'On') : lang === 'zh' ? '关' : 'Off'}
              </button>
            ))}
          </div>
        </div>

        {/* Graphics quality: resolution, antialiasing, shadow detail and crowd size of the 3D scenes */}
        <div className="border-t border-white/10 pt-4">
          <div className="text-xs font-semibold text-[#f5ecd7] mb-1">
            {lang === 'zh' ? '画面质量' : 'Graphics quality'}
          </div>
          <p className="text-[11px] text-[#b8b2a2] mb-2">
            {lang === 'zh'
              ? `决定三维场景的分辨率、抗锯齿、阴影精度、军阵规模，以及是否显示景深与日晕。自动：按显卡选择（本机为“${TIER_NAME[getAutoTier()].zh}”）。`
              : `Sets the resolution, antialiasing, shadow detail and crowd size of the 3D scenes, and whether depth of field and sun glow run. Auto picks by graphics card (${TIER_NAME[getAutoTier()].en} on this machine).`}
          </p>
          <div className="grid grid-cols-4 gap-2">
            {QUALITY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={quality === opt.id}
                onClick={() => setQualityChoice(opt.id)}
                className={`py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                  quality === opt.id
                    ? 'border-amber-300 bg-amber-400/15 text-amber-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {lang === 'zh' ? opt.zh : opt.en}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#cfc7b4] cursor-pointer"
          >
            {tLoc(UI_TEXT.cancel, lang)}
          </button>
          <button
            onClick={() => {
              onSave({
                provider,
                model: model.trim() || undefined,
                apiKey: apiKey.trim() || undefined,
                baseUrl: baseUrl.trim() || undefined,
              });
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-[#d4a853] hover:bg-[#e1b866] text-[#14110d] font-bold text-xs cursor-pointer"
          >
            {tLoc(UI_TEXT.saveSettings, lang)}
          </button>
        </div>
      </div>
    </div>
  );
}
