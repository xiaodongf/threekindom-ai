import { afterEach, describe, expect, it, vi } from 'vitest';

function browser(search = '', initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  const attributes = new Map<string, string>();
  vi.stubGlobal('window', {
    location: { search },
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
  vi.stubGlobal('document', {
    documentElement: { setAttribute: (key: string, value: string) => attributes.set(key, value) },
  });
  return { values, attributes };
}

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('visual theme and Classic palette', () => {
  it('opens a fresh visit in the current palette and keeps the palette across a theme round trip', async () => {
    const { values, attributes } = browser();
    const settings = await import('./artLook.js');
    settings.applyArtLook();
    expect(Object.fromEntries(attributes)).toEqual({ 'data-look': 'myth', 'data-theme': 'classic' });
    settings.setArtLook('classic');
    settings.setVisualTheme('river-ink');
    expect(values.get('tk_look')).toBe('classic');
    expect(attributes.get('data-look')).toBe('river-ink');
    vi.resetModules();
    const reopened = await import('./artLook.js');
    expect(reopened.getVisualTheme()).toBe('river-ink');
    reopened.setVisualTheme('classic');
    expect(attributes.get('data-look')).toBe('classic');
  });

  it.each([
    ['?look=myth', 'classic', 'myth'],
    ['?look=classic', 'classic', 'classic'],
    ['?theme=river-ink&look=classic', 'river-ink', 'classic'],
    ['?theme=classic', 'classic', 'myth'],
    ['?theme=unknown', 'river-ink', 'myth'],
  ])('previews %s without changing the saved selection', async (search, theme, palette) => {
    const { values } = browser(search, { tk_visual_theme: 'river-ink', tk_look: 'myth' });
    const { getVisualTheme, getArtLook, applyArtLook } = await import('./artLook.js');
    applyArtLook();
    expect(getVisualTheme()).toBe(theme);
    expect(getArtLook()).toBe(palette);
    expect(Object.fromEntries(values)).toEqual({ tk_visual_theme: 'river-ink', tk_look: 'myth' });
  });

  it('lets a player switch with storage disabled', async () => {
    browser();
    Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('unavailable'); } });
    const { getVisualTheme, setVisualTheme } = await import('./artLook.js');
    expect(getVisualTheme()).toBe('classic');
    setVisualTheme('river-ink');
    expect(getVisualTheme()).toBe('river-ink');
  });
});
