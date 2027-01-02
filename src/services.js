// صفحة "خدماتنا": الطلبات الخاصة، طريقة الطلب، التوصيل والأسئلة
import { WHATSAPP, BIZ, CATS, SHOP, T } from './data.js';

const S = {
  ar: { title: 'خدماتنا', special: 'اطلب على ذوقك', cake: 'تورتة مخصوصة', party: 'مناسبة أو كمية', occ: 'المناسبة', occs: ['عيد ميلاد', 'خطوبة أو فرح', 'تخرج', 'مولود', 'عزومة', 'شغل أو هدايا', 'حاجة تانية'], people: 'عدد الأشخاص', flavor: 'الطعم والحشو', write: 'الكتابة على التورتة', items: 'الأصناف اللي عايزها', budget: 'ميزانيتك (اختياري)', date: 'يوم الاستلام', details: 'تفاصيل تانية', name: 'الاسم', phone: 'رقم الموبايل', send: 'ابعت على واتساب', copy: 'انسخ الطلب', copied: 'اتنسخ. الصقه في واتساب.', failed: 'حدد النص وانسخه.', need: 'اكتب الاسم ورقم الموبايل الأول.', nonum: 'رقم واتساب المحل لسه ما اتضافش.', quote: 'السعر والميعاد بنأكدهم معاك قبل ما نبدأ.', helloCake: 'طلب تورتة مخصوصة من موقع بسكوتة', helloParty: 'طلب مناسبة من موقع بسكوتة',
    how: 'إزاي تطلب', steps: [['اختار', 'من المنيو أو اتمشى في المحل وضيف للطلب.'], ['ابعت', 'الطلب بيتكتب لوحده وتبعته على واتساب.'], ['نأكد', 'بنأكد معاك السعر والميعاد ونبدأ نخبز.']],
    info: 'التوصيل والدفع', areas: 'مناطق التوصيل', fee: 'رسوم التوصيل', hours: 'مواعيد الطلبات', notice: 'الطلب قبلها بـ', payment: 'الدفع', ask: 'بنأكدها معاك على واتساب', insta: 'انستجرام',
    faq: 'أسئلة بتتكرر', qa: [['ينفع أطلب تورتة بتصميم معين؟', 'اكتب الفكرة في النموذج فوق، وابعت صورة التصميم في نفس محادثة الواتساب.'], ['عندي حساسية من حاجة؟', 'منتجاتنا ممكن يكون فيها قمح وبيض ولبن ومكسرات. قولنا قبل الطلب ونأكدلك المكونات.'], ['ينفع أعدّل أو ألغي الطلب؟', 'كلمنا على واتساب في أسرع وقت قبل ما نبدأ التجهيز.'], ['بياناتي بتروح فين؟', 'اسمك ورقمك بيتكتبوا في رسالة الواتساب اللي انت بتبعتها بنفسك. الموقع مبيخزنهمش.']] },
  en: { title: 'Services', special: 'Made to order', cake: 'Custom cake', party: 'Event or bulk order', occ: 'Occasion', occs: ['Birthday', 'Engagement or wedding', 'Graduation', 'New baby', 'Gathering', 'Office or gifts', 'Something else'], people: 'How many people', flavor: 'Flavour and filling', write: 'Message on the cake', items: 'What would you like', budget: 'Budget (optional)', date: 'Day', details: 'Anything else', name: 'Name', phone: 'Mobile number', send: 'Send on WhatsApp', copy: 'Copy request', copied: 'Copied. Paste it into WhatsApp.', failed: 'Select the text and copy it.', need: 'Add your name and mobile number first.', nonum: 'The shop WhatsApp number is not set yet.', quote: 'We confirm the price and day with you before we start.', helloCake: 'Custom cake request from the Bascota site', helloParty: 'Event request from the Bascota site',
    how: 'How to order', steps: [['Choose', 'Use the menu or walk the shop and add to your order.'], ['Send', 'The order writes itself; send it on WhatsApp.'], ['Confirm', 'We confirm price and day, then bake.']],
    info: 'Delivery and payment', areas: 'Delivery areas', fee: 'Delivery fee', hours: 'Order hours', notice: 'Order ahead by', payment: 'Payment', ask: 'We confirm this on WhatsApp', insta: 'Instagram',
    faq: 'Common questions', qa: [['Can I ask for a specific cake design?', 'Describe it in the form above and send a picture in the same WhatsApp chat.'], ['What about allergies?', 'Our products may contain wheat, eggs, dairy and nuts. Tell us first and we will confirm ingredients.'], ['Can I change or cancel?', 'Message us on WhatsApp as early as you can, before we start preparing.'], ['Where do my details go?', 'Your name and number go into the WhatsApp message you send yourself. The site does not store them.']] },
};
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const serviceTitle = lang => S[lang].title;

export default function makeServices(el) {
  const form = { kind: 'cake', occ: 0, people: '', flavor: '', write: '', items: {}, budget: '', date: '', details: '', name: '', phone: '' };
  let lang = 'ar';
  const q = s => el.querySelector(s);
  const text = () => {
    const s = S[lang], cake = form.kind === 'cake';
    const line = (label, v) => v.trim() ? [`${label}: ${v.trim()}`] : [];
    return [cake ? s.helloCake : s.helloParty, '', `${s.occ}: ${s.occs[form.occ]}`, ...line(s.people, form.people), ...(cake ? [...line(s.flavor, form.flavor), ...line(s.write, form.write)] : [...line(s.items, CATS.filter(c => form.items[c.id]).map(c => c[lang]).join(lang === 'ar' ? '، ' : ', ')), ...line(s.budget, form.budget)]), ...line(s.date, form.date), ...line(s.details, form.details), '', `${s.name}: ${form.name}`, `${s.phone}: ${form.phone}`].join('\n');
  };
  const note = () => !SHOP.accepting ? SHOP.closedMsg[lang] || T[lang].closed : WHATSAPP ? '' : S[lang].nonum;
  const sync = () => { if (SHOP.accepting) q('#s-send').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text())}`; q('#s-send').classList.toggle('off', !SHOP.accepting); q('#s-copy').disabled = !SHOP.accepting; };
  function draw(l = lang) {
    lang = l; const s = S[l], cake = form.kind === 'cake';
    const d = new Date(Date.now() + 864e5), min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const inp = (id, label, extra = 'maxlength="100"', type = 'text') => `<label for="s-${id}">${label}<input id="s-${id}" name="${id}" type="${type}" value="${esc(form[id])}" ${extra}></label>`;
    q('#svct').textContent = s.title; q('#svcx').setAttribute('aria-label', l === 'ar' ? 'اقفل' : 'Close');
    q('#svcbody').innerHTML = `
    <section class="svc"><h3>${s.special}</h3>
      <div class="seg l">${['cake', 'party'].map(k => `<button type="button" data-kind="${k}" aria-pressed="${form.kind === k}">${s[k]}</button>`).join('')}</div>
      <form id="s-f" class="sform" novalidate>
        <label for="s-occ">${s.occ}<select id="s-occ" name="occ">${s.occs.map((o, i) => `<option value="${i}" ${i === +form.occ ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
        ${inp('people', s.people, 'min="1" max="999" inputmode="numeric" maxlength="4"')}
        ${cake ? inp('flavor', s.flavor) + inp('write', s.write, 'maxlength="60"') : `<fieldset><legend>${s.items}</legend>${CATS.map(c => `<label><input type="checkbox" data-item="${c.id}" ${form.items[c.id] ? 'checked' : ''}>${c[l]}</label>`).join('')}</fieldset>` + inp('budget', s.budget, 'maxlength="20"')}
        ${inp('date', s.date, `min="${min}"`, 'date')}${inp('details', s.details, 'maxlength="300"')}
        ${inp('name', s.name, 'autocomplete="name" maxlength="60"')}${inp('phone', s.phone, 'autocomplete="tel" dir="ltr" maxlength="20"', 'tel')}
        <p class="wide">${s.quote}</p>
        <a class="cta l wide" id="s-send" target="_blank" rel="noopener">${s.send}</a><button type="button" class="ghost l wide" id="s-copy">${s.copy}</button><p id="s-msg" class="wide" role="status">${note()}</p><textarea id="s-raw" class="wide" readonly rows="7" hidden></textarea>
      </form></section>
    <section class="svc"><h3>${s.how}</h3><ol class="steps">${s.steps.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol></section>
    <section class="svc"><h3>${s.info}</h3><dl>${['areas', 'fee', 'hours', 'notice', 'payment'].map(k => `<div><dt>${s[k]}</dt><dd>${esc(BIZ[k][l] || s.ask)}</dd></div>`).join('')}${/^[\w.]+$/.test(BIZ.instagram) ? `<div><dt>${s.insta}</dt><dd><a href="https://instagram.com/${BIZ.instagram}" target="_blank" rel="noopener" dir="ltr">@${BIZ.instagram}</a></dd></div>` : ''}</dl></section>
    <section class="svc"><h3>${s.faq}</h3>${s.qa.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</section>`;
    const f = q('#s-f'), msg = q('#s-msg'), ok = () => form.name.trim() && form.phone.trim();
    f.oninput = e => { const t = e.target; if (t.dataset.item) form.items[t.dataset.item] = t.checked; else if (t.name) form[t.name] = t.value; sync(); msg.textContent = note(); };
    f.onsubmit = e => e.preventDefault();
    q('#s-send').onclick = e => { if (!ok()) { e.preventDefault(); msg.textContent = s.need; } };
    q('#s-copy').onclick = async () => { if (!ok()) { msg.textContent = s.need; return; } try { await navigator.clipboard.writeText(text()); msg.textContent = s.copied; } catch { const r = q('#s-raw'); r.hidden = false; r.value = text(); r.select(); msg.textContent = s.failed; } };
    el.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { form.kind = b.dataset.kind; draw(); q(`[data-kind="${form.kind}"]`).focus(); });
    sync();
  }
  return { draw };
}
