import type { Language } from '../../game/types.js';
import { setVisualTheme, useVisualTheme, type VisualTheme } from '../../utils/artLook.js';

const themes: ReadonlyArray<{ id: VisualTheme; en: string; zh: string; thumbnail: string }> = [
  { id: 'classic', en: 'Classic', zh: '经典', thumbnail: '/art/bg_title_hero_thumb.webp' },
  { id: 'river-ink', en: 'River & Ink', zh: '江山水墨', thumbnail: '/art/river-ink/cover-thumb.webp' },
];

export function VisualThemeSwitch({ lang, showArt = false }: { lang: Language; showArt?: boolean }) {
  const selected = useVisualTheme();
  return (
    <div className={`visual-theme-switch${showArt ? ' with-art' : ''}`} role="group"
      aria-label={lang === 'zh' ? '视觉主题' : 'Visual theme'}>
      {themes.map(theme => (
        <button key={theme.id} type="button" aria-pressed={selected === theme.id}
          data-theme-choice={theme.id} onClick={() => setVisualTheme(theme.id)}>
          {showArt && <img src={theme.thumbnail} alt="" width="42" height="29" />}
          <span>{theme[lang]}</span>
        </button>
      ))}
    </div>
  );
}
