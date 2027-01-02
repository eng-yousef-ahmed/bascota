// ===== غيّر هنا: رقم الواتساب والأسعار والمنتجات =====
export let WHATSAPP = '';
export const setWhatsapp = n => { WHATSAPP = n; };            // مثال: '201XXXXXXXXX' بالكود الدولي من غير + أو أصفار
export const CUR = { ar: 'ج.م', en: 'EGP' };

export const P = {
  choc: { c: 'cookies', e: 25, ar: ['كوكيز شوكولاتة', 'قلب طري وحروف مقرمشة، بقطع شوكولاتة كبيرة.'], en: ['Choc chip cookie', 'Soft centre, crisp edge, chocolate chunks.'] },
  butter: { c: 'cookies', e: 150, ar: ['بيتي فور نص كيلو', 'بسكوت زبدة سادة وشوكولاتة، دايب ومعاه الشاي.'], en: ['Petit four 500 g', 'Vanilla and chocolate butter biscuits.'] },
  maamoul: { c: 'oriental', e: 180, ar: ['معمول بالتمر ١٢ قطعة', 'عجينة سمنة وحشو تمر وعليه سكر بودرة.'], en: ['Date maamoul, 12', 'Ghee pastry, date filling, icing sugar.'] },
  maamoulg: { c: 'oriental', e: 180, ar: ['معمول محمّر ١٢ قطعة', 'منقوش ومحمّر من الفرن.'], en: ['Golden maamoul, 12', 'Stamped and baked golden.'] },
  baklava: { c: 'oriental', e: 220, ar: ['بقلاوة نص كيلو', 'رقايق رفيعة وفستق وشربات.'], en: ['Baklava 500 g', 'Thin layers, pistachio and syrup.'] },
  kunafa: { c: 'oriental', e: 220, ar: ['صينية كنافة', 'محمرة ومقرمشة، بحشو مطّاط وفستق.'], en: ['Kunafa tray', 'Golden and crisp, stretchy filling, pistachio.'] },
  basbousa: { c: 'oriental', e: 160, ar: ['صينية بسبوسة', 'سميد وسمنة وشربات، ولوزاية فوقها.'], en: ['Basbousa tray', 'Semolina, ghee and syrup, topped with almond.'] },
  croissant: { c: 'bakery', e: 35, ar: ['كرواسون زبدة', 'طبقات مورّقة ومقرمشة.'], en: ['Butter croissant', 'Flaky, crisp layers.'] },
  danish: { c: 'bakery', e: 45, ar: ['دانش بالفواكه', 'عجينة مورّقة وكريمة وفواكه طازة.'], en: ['Fruit danish', 'Puff pastry, cream and fresh fruit.'] },
  cinnamon: { c: 'bakery', e: 160, ar: ['سينابون ٤ قطع', 'قرفة ملفوفة وصوص أبيض.'], en: ['Cinnamon rolls, 4', 'Cinnamon swirls with white icing.'] },
  fiteer: { c: 'bakery', e: 150, ar: ['فطير مشلتت', 'مورّق بالسمنة، ومعاه عسل.'], en: ['Fiteer meshaltet', 'Flaky ghee pastry, served with honey.'] },
  donut: { c: 'bakery', e: 150, ar: ['دونات ٦ قطع', 'طرية ومغطية بجليز لامع.'], en: ['Glazed donuts, 6', 'Soft rings with a shiny glaze.'] },
  waffle: { c: 'waffles', e: 110, ar: ['وافل بالفواكه', 'سخن ومقرمش، بفراولة وتوت وعسل.'], en: ['Fruit waffle', 'Warm and crisp, berries and syrup.'] },
  pancake: { c: 'waffles', e: 90, ar: ['بان كيك', 'طبقات طرية بالعسل والزبدة.'], en: ['Pancake stack', 'Fluffy layers, syrup and butter.'] },
  choccake: { c: 'cakes', e: 450, ar: ['تورتة شوكولاتة', 'كريمة شوكولاتة وجاناش سايح.'], en: ['Chocolate cake', 'Chocolate buttercream and ganache drip.'] },
  pound: { c: 'cakes', e: 150, ar: ['كيك إنجليزي', 'كيكة زبدة طرية، تتقطع شرايح.'], en: ['Butter loaf cake', 'Soft butter cake, sliceable.'] },
  swiss: { c: 'cakes', e: 160, ar: ['سويسرول', 'إسفنج خفيف ملفوف بالمربى.'], en: ['Swiss roll', 'Light sponge rolled with jam.'] },
  cheesecake: { c: 'cakes', e: 75, ar: ['قطعة تشيز كيك', 'كريمية على قاعدة بسكوت.'], en: ['Cheesecake slice', 'Creamy, on a biscuit base.'] },
  brownie: { c: 'cakes', e: 180, ar: ['علبة براونيز ٦', 'طرية من جوه ووشها مقرمش.'], en: ['Brownies, box of 6', 'Fudgy inside, crackly top.'] },
  muffin: { c: 'cakes', e: 40, ar: ['مافن شوكولاتة', 'بالتوت الأزرق والنعناع.'], en: ['Chocolate muffin', 'With blueberries and mint.'] },
};

export const CATS = [
  { id: 'cookies', ar: 'كوكيز وبسكوت', en: 'Cookies' },
  { id: 'oriental', ar: 'حلويات شرقية', en: 'Oriental' },
  { id: 'bakery', ar: 'مخبوزات', en: 'Pastries' },
  { id: 'waffles', ar: 'وافل وبان كيك', en: 'Waffles' },
  { id: 'cakes', ar: 'كيك', en: 'Cakes' },
];
// الأقسام اللي بتظهر صورها في كل ركن (رقم الركن: الأقسام)
export const ROOM_CATS = { 3: ['cookies'], 4: ['oriental'], 5: ['bakery'], 6: ['waffles', 'cakes'] };

export const NODES = [
  { id: 'plan',   ar: ['المسقط', 'المسقط', 'باب واحد وأربع أركان. اختار ركن وادخل.'], en: ['Plan', 'The plan', 'One shutter, four corners. Pick one and walk in.'] },
  { id: 'all',    ar: ['المحل', 'بيت المخبوزات', 'السقف مفتوح والفرن شغال. جرّب المفاتيح أو اختار ركن وادخل.'], en: ['Bakery', 'The bake house', 'Roof off, oven on. Flip a switch, or pick a corner and walk in.'] },
  { id: 'street', ar: ['الباب', 'من البيت', 'بنخبز في مطبخ البيت ونبعت لحد بابك.'], en: ['Front door', 'Home made', 'Baked in a home kitchen and sent to your door.'] },
  { id: 'cookie', ar: ['الكوكيز والبسكوت', 'حيطة البسكوت', 'كوكيز وبسكوت طالع من الفرن. دوس على نقطة وضيف لطلبك.'], en: ['Cookies', 'Biscuit wall', 'Cookies and biscuits fresh from the oven. Tap a dot to add.'] },
  { id: 'sharqi', ar: ['حلويات شرقية', 'ركن الشرقي', 'بسمنة وشربات على أصوله.'], en: ['Oriental sweets', 'Sweet corner', 'Ghee and syrup, done properly.'] },
  { id: 'oven',   ar: ['المخبوزات', 'ركن المخبوزات', 'كرواسون ودانش وفطير، طالعين من الفرن.'], en: ['Pastries', 'Pastry corner', 'Croissants, danish and fiteer, straight from the oven.'] },
  { id: 'cake',   ar: ['وافل وحلويات', 'ركن الحلويات', 'وافل وبراونيز، وتورتة على ذوقك.'], en: ['Waffles & cakes', 'Dessert studio', 'Waffles, brownies and cakes made your way.'] },
  { id: 'pay',    ar: ['الكاشير', 'الحساب', 'راجع طلبك، اكتب بياناتك، وابعته على واتساب.'], en: ['Checkout', 'Checkout', 'Review your order, add your details and send it on WhatsApp.'] },
];

export const FX = [
  { id: 'light', ar: 'الأنوار', en: 'Lights' },
  { id: 'neon',  ar: 'يافطة النيون', en: 'Neon sign' },
  { id: 'lamp',  ar: 'عواميد الشارع', en: 'Street lamps' },
  { id: 'shelf', ar: 'خَبزة جديدة', en: 'Fresh batch' },
  { id: 'door',  ar: 'باب الشيش', en: 'Shutter' },
];
export const NODE_FX = [[], ['light','neon','lamp','shelf','door'], ['light','neon','lamp','door'], ['light','shelf'], ['light','shelf'], ['light','neon'], ['light','neon','shelf'], ['light','neon']];

export const T = {
  ar: { out: 'خلص النهارده', closed: 'مش بنستقبل طلبات دلوقتي.', menu: 'المنيو', see: 'شوف الصور والأسعار', all: 'الكل', brand: 'بسكوتة', view: ['منظر 3D', 'امشي', 'المسقط'], cart: 'طلبك', add: 'ضيف للطلب', added: 'اتضاف', soon: 'الخبزة الجاية قريب', hintKey: 'بالأسهم أو WASD، واسحب علشان تتفرج.', hintTouch: 'اسحب علشان تتفرج', empty: 'لسه فاضي.', emptyP: 'روح لحيطة البسكوت ودوس على أي نقطة تعجبك.', go: 'وديني هناك', total: 'الإجمالي', sample: 'الأسعار تجريبية.', name: 'الاسم', phone: 'رقم الموبايل', how: 'الاستلام', pick: 'استلام من البيت', deliver: 'توصيل', addr: 'العنوان', date: 'يوم الاستلام', notes: 'ملاحظات', next: 'التالي', pay: 'راجع طلبك وادفع', added1: 'في السلة', send: 'ابعت الطلب على واتساب', copy: 'انسخ الطلب', copied: 'اتنسخ. الصقه في واتساب.', failed: 'حدد النص وانسخه.', need: 'اكتب الاسم ورقم الموبايل الأول.', nonum: 'رقم واتساب المحل لسه ما اتضافش.', hello: 'طلب جديد من موقع بسكوتة', orderNo: 'رقم الطلب', again: 'اطلب تاني نفس آخر طلب', less: 'أقل', more: 'أكتر', close: 'اقفل', loading: 'بنسخّن الفرن…' },
  en: { out: 'Sold out', closed: 'We are not taking orders right now.', menu: 'Menu', see: 'See photos and prices', all: 'All', brand: 'Bascota', view: ['3D view', 'Walk', 'Plan'], cart: 'Your order', add: 'Add to order', added: 'Added', soon: 'Next batch soon', hintKey: 'Arrows or WASD to walk. Drag to look.', hintTouch: 'Drag to look around', empty: 'Still empty.', emptyP: 'Walk to the biscuit wall and tap anything that looks good.', go: 'Take me there', total: 'Total', sample: 'Sample prices.', name: 'Name', phone: 'Mobile number', how: 'Getting it', pick: 'Pick up', deliver: 'Delivery', addr: 'Address', date: 'Day', notes: 'Notes', next: 'Next', pay: 'Review and check out', added1: 'in your basket', send: 'Send order on WhatsApp', copy: 'Copy order', copied: 'Copied. Paste it into WhatsApp.', failed: 'Select the text and copy it.', need: 'Add your name and mobile number first.', nonum: 'The shop WhatsApp number is not set yet.', hello: 'New order from the Bascota site', orderNo: 'Order no.', again: 'Order the same again', less: 'One less', more: 'One more', close: 'Close', loading: 'Warming the oven…' },
};

export const SHOP = { announce: { ar: '', en: '' }, accepting: true, closedMsg: { ar: '', en: '' } };

// ===== معلومات المحل: املأ اللي عندك، والفاضي بيظهر "بنأكدها معاك على واتساب" =====
export const BIZ = {
  areas: { ar: '', en: '' },      // مناطق التوصيل، مثال: 'مدينة نصر ومصر الجديدة'
  fee: { ar: '', en: '' },        // رسوم التوصيل
  hours: { ar: '', en: '' },      // مواعيد استقبال الطلبات
  notice: { ar: '', en: '' },     // الطلب قبلها بقد إيه
  payment: { ar: '', en: '' },    // طرق الدفع
  instagram: '',                  // اسم الحساب من غير @
};
