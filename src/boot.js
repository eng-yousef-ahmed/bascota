// بيقرأ إعدادات لوحة التحكم والهوية ويطبقها قبل ما الموقع يشتغل
import { BRAND, rgb } from './brand.js';
import { apply } from './apply.js';

async function load() {
  if (!/^https?:$/.test(location.protocol)) return null;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 3500);
  try { const r = await fetch('/api/config', { signal: ctl.signal }); if (!r.ok) throw 0; const c = await r.json(); try { localStorage.setItem('bascota.cfg', JSON.stringify(c)); } catch {} return c; }
  catch { try { return JSON.parse(localStorage.getItem('bascota.cfg')); } catch { return null; } }
  finally { clearTimeout(timer); }
}

(async () => {
  const cfg = await load();
  try { if (cfg) apply(cfg); } catch (e) { console.error(e); }
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(BRAND.colors)) root.setProperty('--' + k, v);
  root.setProperty('--cocoa-rgb', rgb(BRAND.colors.cocoa)); root.setProperty('--cream-rgb', rgb(BRAND.colors.cream));
  await import('./main.js');
})();
