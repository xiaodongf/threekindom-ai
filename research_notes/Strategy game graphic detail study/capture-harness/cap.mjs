// Headless Chrome capture over the DevTools protocol, in real time.
// usage: node --experimental-websocket cap.mjs spec.json
// spec: { url, width, height, port, uncapped, steps: [{ wait, eval, shot, wheel:{x,y,dy,n}, click:{x,y}, log }] }
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const spec = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const W = spec.width ?? 1600;
const H = spec.height ?? 900;
const port = spec.port ?? 9333;
const scratch = path.dirname(new URL(import.meta.url).pathname);
const profile = path.join(scratch, `profile-${port}`);
rmSync(profile, { recursive: true, force: true });
mkdirSync(profile, { recursive: true });

const flags = [
  '--headless=new',
  '--use-gl=angle',
  '--use-angle=gl-egl',
  '--enable-gpu',
  '--ignore-gpu-blocklist',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  `--window-size=${W},${H}`,
  '--hide-scrollbars',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--mute-audio',
  '--force-device-scale-factor=1',
  'about:blank',
];
if (spec.uncapped) flags.unshift('--disable-frame-rate-limit', '--disable-gpu-vsync');
const chrome = spawn('/usr/bin/google-chrome', flags, { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const HOOK = `
(() => {
  const s = (window.__gl = { calls: 0, tris: 0, frames: [], last: { calls: 0, tris: 0 }, ctxs: 0, lastTs: 0, ms: [] });
  const P = WebGL2RenderingContext.prototype;
  const triOf = (mode, count) => (mode === 4 ? count / 3 : mode === 5 || mode === 6 ? Math.max(0, count - 2) : 0);
  const wrap = (name, fn) => { const o = P[name]; P[name] = function (...a) { s.calls++; s.tris += fn(a); return o.apply(this, a); }; };
  wrap('drawElements', (a) => triOf(a[0], a[1]));
  wrap('drawArrays', (a) => triOf(a[0], a[2]));
  wrap('drawElementsInstanced', (a) => triOf(a[0], a[1]) * a[4]);
  wrap('drawArraysInstanced', (a) => triOf(a[0], a[2]) * a[3]);
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const c = gc.call(this, type, ...rest);
    if (c && (type === 'webgl2' || type === 'webgl')) { s.ctxs++; (s.list = s.list || []).includes(c) || s.list.push(c); }
    return c;
  };
  const tick = (ts) => {
    if (window.__glSync && s.list) for (const g of s.list) { try { g.finish(); } catch (e) {} }
    s.frames.push({ calls: s.calls - s.last.calls, tris: Math.round(s.tris - s.last.tris) });
    if (s.frames.length > 240) s.frames.shift();
    s.last = { calls: s.calls, tris: s.tris };
    if (s.lastTs) { s.ms.push(ts - s.lastTs); if (s.ms.length > 240) s.ms.shift(); }
    s.lastTs = ts;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__glStats = () => {
    const f = s.frames.slice(-120).filter((x) => x.calls > 0);
    const med = (arr) => { const b = [...arr].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
    const ms = s.ms.slice(-120);
    return { ctxs: s.ctxs, frames: f.length, callsMedian: med(f.map((x) => x.calls)), trisMedian: med(f.map((x) => x.tris)), frameMsMedian: +med(ms).toFixed(2), frameMsP90: +([...ms].sort((a, b) => a - b)[Math.floor(ms.length * 0.9)] || 0).toFixed(2) };
  };
})();
`;

let ws;
let id = 0;
const pending = new Map();
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const i = ++id;
    pending.set(i, { resolve, reject });
    ws.send(JSON.stringify({ id: i, method, params }));
  });

async function main() {
  let target;
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      target = list.find((t) => t.type === 'page');
      if (target) break;
    } catch {}
    await sleep(200);
  }
  if (!target) throw new Error('no devtools target');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  const logs = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
      else p.resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      logs.push('EXC ' + (msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text));
    } else if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.type === 'warning')) {
      logs.push(msg.params.type + ' ' + msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
    }
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: spec.dpr ?? 1, mobile: false });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
  await send('Page.navigate', { url: spec.url });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) return { error: r.exceptionDetails.exception?.description || r.exceptionDetails.text };
    return r.result.value;
  };
  for (const step of spec.steps) {
    if (step.eval) {
      const out = await ev(step.eval);
      if (step.log) console.log(`[${step.log}]`, JSON.stringify(out));
    }
    if (step.wheel) {
      for (let i = 0; i < (step.wheel.n ?? 1); i++) {
        await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: step.wheel.x, y: step.wheel.y, deltaX: 0, deltaY: step.wheel.dy });
        await sleep(step.wheel.gap ?? 60);
      }
    }
    if (step.click) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', { type, x: step.click.x, y: step.click.y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
        await sleep(30);
      }
    }
    if (step.wait) await sleep(step.wait);
    if (step.shot) {
      let clip = step.clip;
      if (typeof clip === 'string') {
        const b = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(clip)}); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}})()`);
        clip = b ? { ...b, scale: 1 } : undefined;
      }
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, ...(clip ? { clip } : {}) });
      writeFileSync(step.shot, Buffer.from(r.data, 'base64'));
      console.log('shot', step.shot);
    }
  }
  if (logs.length) console.log('page logs:', [...new Set(logs)].slice(0, 12).join('\n  '));
}

main()
  .catch((e) => console.error('FAILED', e.message))
  .finally(() => {
    try { ws?.close(); } catch {}
    chrome.kill('SIGKILL');
    setTimeout(() => process.exit(0), 300);
  });
