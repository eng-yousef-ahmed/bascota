// منطق السيرفر: الدخول، حفظ المتجر والهوية، ورفع الصور
import { randomBytes, scrypt, createHmac, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { cleanStore, cleanTheme } from '../../src/schema.js';

const kdf = promisify(scrypt);
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const err = (message, status = 400) => json({ error: message }, status);
const hash = async (pw, salt = randomBytes(16).toString('hex')) => ({ salt, key: (await kdf(pw, salt, 32)).toString('hex') });
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const matches = async (pw, rec) => same((await hash(pw, rec.salt)).key, rec.key);
const strong = pw => typeof pw === 'string' && pw.length >= 10 && pw.length <= 100;
const TTL = 8 * 3600e3, WINDOW = 15 * 60e3;
const kind = b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : b.length > 12 && b.toString('latin1', 1, 4) === 'PNG' && b[0] === 0x89 ? 'image/png' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : null;

export function createApi(store, env = {}) {
  const get = k => store.get(k, { type: 'json' });
  const sign = (body, secret) => createHmac('sha256', secret).update(body).digest('base64url');
  const token = (auth, role) => { const b = Buffer.from(JSON.stringify({ r: role, v: auth[role].ver, e: Date.now() + TTL })).toString('base64url'); return `${b}.${sign(b, auth.secret)}`; };
  async function who(req) {
    const [b, s] = (req.headers.get('authorization') || '').replace(/^Bearer /, '').split('.'); if (!b || !s) return null;
    const auth = await get('auth'); if (!auth || !same(sign(b, auth.secret), s)) return null;
    const p = JSON.parse(Buffer.from(b, 'base64url')); return p.e > Date.now() && auth[p.r]?.ver === p.v ? p.r : null;
  }
  // 8 محاولات غلط من نفس العنوان في ربع ساعة، و60 من الكل
  async function limiter(ip) {
    const keys = [['try/' + createHash('sha256').update(ip).digest('hex').slice(0, 24), 8], ['try/all', 60]];
    const now = Date.now(), recs = await Promise.all(keys.map(async ([k]) => { const r = await get(k); return r && now - r.t < WINDOW ? r : { n: 0, t: now }; }));
    return { blocked: recs.some((r, i) => r.n >= keys[i][1]), fail: () => Promise.all(recs.map((r, i) => store.setJSON(keys[i][0], { n: r.n + 1, t: r.t }))), ok: () => store.delete(keys[0][0]) };
  }
  const body = async req => { const t = await req.text(); if (t.length > 900000) throw new Error('الملف كبير'); return JSON.parse(t || '{}'); };

  async function route(req, ip) {
    const path = new URL(req.url).pathname.replace(/^\/api\//, ''), m = req.method;
    if (m === 'GET' && path === 'config') {
      const [s, theme, auth] = await Promise.all([get('store'), get('theme'), get('auth')]);
      return json({ rev: s?.rev || 0, store: s?.data || null, theme: theme || null, ready: !!auth });
    }
    if (m === 'GET' && path.startsWith('img/')) {
      const id = path.slice(4); if (!/^[a-f0-9]{32}$/.test(id)) return err('مفيش', 404);
      const data = await store.get('img/' + id, { type: 'arrayBuffer' }); if (!data) return err('مفيش', 404);
      return new Response(data, { headers: { 'content-type': kind(Buffer.from(data)) || 'application/octet-stream', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
    }
    if (m === 'POST' && (path === 'login' || path === 'setup')) {
      const lim = await limiter(ip); if (lim.blocked) return err('محاولات كتير. استنى ربع ساعة.', 429);
      const b = await body(req);
      if (path === 'setup') {
        if (!env.SETUP_CODE || env.SETUP_CODE.length < 12) return err('كود التفعيل مش متضاف في Netlify', 503);
        if (typeof b.code !== 'string' || !same(b.code.trim(), env.SETUP_CODE)) { await lim.fail(); return err('كود التفعيل غلط', 403); }
        if (!strong(b.devPassword) || !strong(b.ownerPassword)) return err('كلمة السر 10 حروف على الأقل');
        if (b.devPassword === b.ownerPassword) return err('لازم كلمتين مختلفتين');
        const old = await get('auth'), ver = Date.now();
        await store.setJSON('auth', { secret: old?.secret || randomBytes(32).toString('hex'), dev: { ...await hash(b.devPassword), ver }, owner: { ...await hash(b.ownerPassword), ver } });
        return json({ ok: true });
      }
      const auth = await get('auth'); if (!auth) return err('الحسابات لسه ما اتعملتش', 409);
      const pw = typeof b.password === 'string' ? b.password.slice(0, 100) : '';
      for (const role of ['dev', 'owner']) if (await matches(pw, auth[role])) { await lim.ok(); return json({ token: token(auth, role), role }); }
      await lim.fail(); return err('كلمة السر غلط', 401);
    }

    const role = await who(req); if (!role) return err('سجّل دخول من جديد', 401);
    const dev = role === 'dev';
    if (m === 'POST' && path === 'password') {
      const b = await body(req), auth = await get('auth'), target = dev && b.target === 'owner' ? 'owner' : role, other = target === 'dev' ? 'owner' : 'dev';
      if (!await matches(String(b.current || ''), auth[role])) return err('كلمة السر الحالية غلط', 403);
      if (!strong(b.next)) return err('كلمة السر 10 حروف على الأقل');
      if (await matches(b.next, auth[other])) return err('اختار كلمة سر تانية');
      auth[target] = { ...await hash(b.next), ver: Date.now() }; await store.setJSON('auth', auth);
      return json({ ok: true, token: target === role ? token(auth, role) : undefined });
    }
    if (m === 'PUT' && path === 'store') {
      const b = await body(req), cur = await get('store');
      if ((cur?.rev || 0) !== b.rev) return err('حد عدّل المتجر قبلك. حدّث الصفحة وعيد التعديل.', 409);
      const data = cleanStore(b.store), rev = (cur?.rev || 0) + 1;
      if (cur) await store.setJSON('store.prev', cur);
      await store.setJSON('store', { rev, data }); return json({ rev, store: data });
    }
    if (m === 'POST' && path === 'undo') {
      const [cur, prev] = await Promise.all([get('store'), get('store.prev')]); if (!cur || !prev) return err('مفيش نسخة قبل دي', 404);
      const rev = cur.rev + 1; await store.setJSON('store.prev', cur); await store.setJSON('store', { rev, data: prev.data }); return json({ rev, store: prev.data });
    }
    if (m === 'PUT' && path === 'theme') {
      if (!dev) return err('للمطوّر بس', 403);
      const b = await body(req); if (b.theme === null) { await store.delete('theme'); return json({ theme: null }); }
      const theme = cleanTheme(b.theme); await store.setJSON('theme', theme); return json({ theme });
    }
    if (m === 'POST' && path === 'image') {
      const data = Buffer.from(await req.arrayBuffer());
      if (data.length > 800000) return err('الصورة كبيرة', 413);
      if (!kind(data)) return err('الملف ده مش صورة');
      const id = randomBytes(16).toString('hex'); await store.set('img/' + id, data.buffer.slice(data.byteOffset, data.byteOffset + data.length)); return json({ id });
    }
    return err('مفيش', 404);
  }

  return async (req, ip = 'unknown') => {
    try { return await route(req, ip); }
    catch (e) { if (e instanceof SyntaxError) return err('الملف مش JSON سليم'); if (/[\u0600-\u06FF]/.test(e.message)) return err(e.message); console.error(e); return err('حصل خطأ في السيرفر', 500); }
  };
}
