// ميزات للعميل: ساعدني أختار، البحث، المفضلة، مشاركة المنتج
import { P, CATS } from './data.js';

export const X = {
  ar: { help: 'ساعدني أختار', budget: 'ميزانيتك', like: 'بتحب إيه؟', suggest: 'اقترح عليّ', again: 'اقتراح تاني', addAll: 'ضيف الكل للطلب', none: 'الميزانية أقل من أرخص صنف في اختيارك.', sum: 'الإجمالي', search: 'دوّر على صنف…', favs: 'المفضلة', nofav: 'دوس على القلب جنب أي صنف علشان يتحفظ هنا.', noresult: 'مفيش صنف بالاسم ده.', fav: 'ضيف للمفضلة', share: 'شارك', linked: 'اللينك اتنسخ', gift: 'الطلب ده هدية', to: 'اسم اللي هيستلم', card: 'رسالة الكارت', giftLine: 'هدية' },
  en: { help: 'Help me choose', budget: 'Your budget', like: 'What do you like?', suggest: 'Suggest', again: 'Try another', addAll: 'Add all to order', none: 'The budget is below the cheapest item you picked.', sum: 'Total', search: 'Search…', favs: 'Favourites', nofav: 'Tap the heart on any item to keep it here.', noresult: 'Nothing matches that.', fav: 'Add to favourites', share: 'Share', linked: 'Link copied', gift: 'This order is a gift', to: 'Recipient name', card: 'Card message', giftLine: 'Gift' },
};
export const norm = s => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652]/g, '').trim();
export const matches = (id, q) => !q || ['ar', 'en'].some(l => norm(P[id][l].join(' ')).includes(norm(q)));

// تشكيلة متنوعة في حدود الميزانية: صنف من كل قسم بالدور
export function suggest(budget, cats) {
  const pool = cats.map(c => Object.keys(P).filter(id => P[id].c === c && !P[id].out).sort(() => Math.random() - .5));
  pool.sort(() => Math.random() - .5);
  const out = {}; let left = budget, took = true;
  while (took) {
    took = false;
    for (const list of pool) { const i = list.findIndex(id => P[id].e <= left); if (i >= 0) { const [id] = list.splice(i, 1); out[id] = 1; left -= P[id].e; took = true; } }
  }
  return out;
}

export function helper(el, { lang, money, addAll }) {
  const x = X[lang()], state = el._state ??= { budget: 500, cats: new Set(CATS.map(c => c.id)), pick: null };
  const draw = () => {
    const ids = Object.keys(state.pick || {}), total = ids.reduce((a, k) => a + P[k].e, 0);
    el.innerHTML = `<div class="inner helper"><button class="x" aria-label="${lang() === 'ar' ? 'اقفل' : 'Close'}">×</button><h2 class="d">${x.help}</h2>
    <label class="budget">${x.budget}: <b>${money(state.budget)}</b><input type="range" min="50" max="2000" step="50" value="${state.budget}"></label>
    <fieldset><legend>${x.like}</legend>${CATS.map(c => `<button type="button" data-c="${c.id}" aria-pressed="${state.cats.has(c.id)}">${c[lang()]}</button>`).join('')}</fieldset>
    <button class="cta l wide go">${state.pick ? x.again : x.suggest}</button>
    ${!state.pick ? '' : ids.length ? `<ul>${ids.map(k => `<li><span>${P[k][lang()][0]}</span><b>${money(P[k].e)}</b></li>`).join('')}<li class="tot"><span>${x.sum}</span><b>${money(total)}</b></li></ul><button class="cta l wide all">${x.addAll}</button>` : `<p>${x.none}</p>`}</div>`;
    const r = el.querySelector('input');
    r.oninput = () => { state.budget = +r.value; el.querySelector('.budget b').textContent = money(state.budget); };
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = b.dataset.c; if (state.cats.has(c)) { if (state.cats.size > 1) state.cats.delete(c); } else state.cats.add(c); b.setAttribute('aria-pressed', state.cats.has(c)); });
    el.querySelector('.go').onclick = () => { state.pick = suggest(state.budget, [...state.cats]); draw(); el.querySelector('.go').focus(); };
    const all = el.querySelector('.all'); if (all) all.onclick = () => { addAll(ids); el.hidden = true; };
  };
  draw(); el.hidden = false; el.querySelector('.x').focus();
}
