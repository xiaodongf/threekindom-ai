import { afterEach, describe, expect, it, vi } from 'vitest';

function browser(search: string, initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  vi.stubGlobal('window', {
    location: { search },
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
  return values;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('lens and brush switches', () => {
  it('starts with all three on and keeps a switched-off one across visits', async () => {
    const values = browser('?quality=high');
    const fx = await import('./sceneFx.js');
    expect(fx.activeSceneFx()).toEqual({ dof: true, rays: true, ink: true });
    fx.setSceneFx({ ink: false });
    expect(JSON.parse(values.get('tk_scene_fx')!)).toEqual({ dof: true, rays: true, ink: false });
    vi.resetModules();
    const reopened = await import('./sceneFx.js');
    expect(reopened.getSceneFx()).toEqual({ dof: true, rays: true, ink: false });
  });

  it('fills a partial or damaged save with the defaults', async () => {
    browser('?quality=high', { tk_scene_fx: '{"rays":false,"dof":"yes"}' });
    const fx = await import('./sceneFx.js');
    expect(fx.getSceneFx()).toEqual({ dof: true, rays: false, ink: true });
  });

  it('leaves out depth of field and glow on the Low tier, but keeps ink', async () => {
    browser('?quality=low');
    const fx = await import('./sceneFx.js');
    expect(fx.activeSceneFx()).toEqual({ dof: false, rays: false, ink: true });
  });

  it('turns effects off for one visit from the address without saving', async () => {
    const values = browser('?quality=medium&fxOff=dof,ink');
    const fx = await import('./sceneFx.js');
    expect(fx.activeSceneFx()).toEqual({ dof: false, rays: true, ink: false });
    expect(fx.getSceneFx()).toEqual({ dof: true, rays: true, ink: true });
    expect(values.has('tk_scene_fx')).toBe(false);
  });
});
