// ===== غيّر هنا: رقم الواتساب والأسعار والمنتجات =====
export const WHATSAPP = '';            // مثال: '9665XXXXXXXX' بالكود الدولي من غير + أو أصفار
export const CUR = { ar: 'ر.س', en: 'SAR' };

export const P = {
  choc:   { e: 8,   ar: ['كوكيز شوكولاتة', 'قلب طري وحروف مقرمشة، بقطع شوكولاتة كبيرة.'], en: ['Choc chip cookie', 'Soft centre, crisp edge, big chocolate chunks.'] },
  box:    { e: 55,  ar: ['علبة كوكيز ٨ قطع', 'شكّل النكهات على مزاجك.'], en: ['Cookie box of 8', 'Mix the flavours any way you like.'] },
  butter: { e: 35,  ar: ['بسكوت زبدة نص كيلو', 'بسكوتة البيت، دايبة ومعاها الشاي.'], en: ['Butter biscuits 500 g', 'The house biscuit. Melts, loves tea.'] },
  ghoraiba:{ e: 40, ar: ['غريبة نص كيلو', 'بالسمنة البلدي وفوقها فستقاية.'], en: ['Ghorayeba 500 g', 'Ghee shortbread with a pistachio on top.'] },
  basbousa:{ e: 45, ar: ['صينية بسبوسة', 'سميد وسمنة وشربات خفيف، بالمكسرات.'], en: ['Basbousa tray', 'Semolina, ghee and a light syrup, with nuts.'] },
  kunafa: { e: 60,  ar: ['صينية كنافة', 'محمرة ومقرمشة، بالقشطة.'], en: ['Kunafa tray', 'Golden and crisp, filled with cream.'] },
  baklava:{ e: 70,  ar: ['بقلاوة مشكلة نص كيلو', 'رقايق رفيعة وفستق وعين جمل.'], en: ['Mixed baklava 500 g', 'Thin layers, pistachio and walnut.'] },
  maamoul:{ e: 50,  ar: ['معمول تمر ١٢ قطعة', 'عجينة سمنة وحشو تمر.'], en: ['Date maamoul, 12', 'Ghee pastry, date filling.'] },
  choccake:{ e: 120, ar: ['تورتة شوكولاتة', 'طبقات كاكاو وجاناش. تكفي ٨ أفراد.'], en: ['Chocolate cake', 'Cocoa layers and ganache. Serves 8.'] },
  berry:  { e: 130, ar: ['تورتة فراولة', 'سبونج فانيليا وكريمة وفراولة طازة.'], en: ['Strawberry cake', 'Vanilla sponge, cream, fresh berries.'] },
  custom: { e: 180, ar: ['تورتة مناسبات', 'اكتب الاسم واللون في الملاحظات. اطلبها قبلها بيومين.'], en: ['Celebration cake', 'Put the name and colour in the notes. Order two days ahead.'] },
  waffle: { e: 35,  ar: ['وافل بالشوكولاتة', 'سخن ومقرمش، بصوص شوكولاتة وفراولة.'], en: ['Chocolate waffle', 'Warm and crisp, chocolate sauce and strawberry.'] },
  brownie:{ e: 60,  ar: ['علبة براونيز ٦', 'طرية من جوه، بالمكسرات.'], en: ['Brownies, box of 6', 'Fudgy, topped with nuts.'] },
  cup:    { e: 60,  ar: ['علبة كب كيك ٦', 'كريمة زبدة بألوان البراند.'], en: ['Cupcakes, box of 6', 'Buttercream in the house colours.'] },
};

export const NODES = [
  { id: 'plan',   ar: ['المسقط', 'المسقط', 'باب واحد وأربع أركان. اختار ركن وادخل.'], en: ['Plan', 'The plan', 'One shutter, four corners. Pick one and walk in.'] },
  { id: 'all',    ar: ['المحل', 'بيت المخبوزات', 'السقف مفتوح والفرن شغال. جرّب المفاتيح أو اختار ركن وادخل.'], en: ['Bakery', 'The bake house', 'Roof off, oven on. Flip a switch, or pick a corner and walk in.'] },
  { id: 'street', ar: ['الباب', 'من البيت', 'بنخبز في مطبخ البيت ونبعت لحد بابك.'], en: ['Front door', 'Home made', 'Baked in a home kitchen and sent to your door.'] },
  { id: 'cookie', ar: ['الكوكيز والبسكوت', 'حيطة البسكوت', 'كوكيز وبسكوت طالع من الفرن. دوس على نقطة وضيف لطلبك.'], en: ['Cookies', 'Biscuit wall', 'Cookies and biscuits fresh from the oven. Tap a dot to add.'] },
  { id: 'sharqi', ar: ['حلويات شرقية', 'ركن الشرقي', 'بسمنة وشربات على أصوله.'], en: ['Oriental sweets', 'Sweet corner', 'Ghee and syrup, done properly.'] },
  { id: 'oven',   ar: ['الفرن', 'الفرن', 'كل صينية بتتعمل بالطلب.'], en: ['Oven', 'The oven', 'Every tray is baked to order.'] },
  { id: 'cake',   ar: ['وافل وحلويات', 'ركن الحلويات', 'وافل وبراونيز، وتورتة على ذوقك.'], en: ['Waffles & cakes', 'Dessert studio', 'Waffles, brownies and cakes made your way.'] },
];

export const FX = [
  { id: 'light', ar: 'الأنوار', en: 'Lights' },
  { id: 'neon',  ar: 'يافطة النيون', en: 'Neon sign' },
  { id: 'lamp',  ar: 'عواميد الشارع', en: 'Street lamps' },
  { id: 'shelf', ar: 'خَبزة جديدة', en: 'Fresh batch' },
  { id: 'door',  ar: 'باب الشيش', en: 'Shutter' },
];
export const NODE_FX = [[], ['light','neon','lamp','shelf','door'], ['light','neon','lamp','door'], ['light','shelf'], ['light','shelf'], ['light','neon'], ['light','neon','shelf']];

export const T = {
  ar: { brand: 'بسكوتة', view: ['منظر 3D', 'امشي', 'المسقط'], cart: 'طلبك', add: 'ضيف للطلب', added: 'اتضاف', soon: 'الخبزة الجاية قريب', hintKey: 'بالأسهم أو WASD، واسحب علشان تتفرج.', hintTouch: 'اسحب علشان تتفرج', empty: 'لسه فاضي.', emptyP: 'روح لحيطة البسكوت ودوس على أي نقطة تعجبك.', go: 'وديني هناك', total: 'الإجمالي', sample: 'الأسعار تجريبية.', name: 'الاسم', phone: 'رقم الموبايل', how: 'الاستلام', pick: 'استلام من البيت', deliver: 'توصيل', addr: 'العنوان', date: 'يوم الاستلام', notes: 'ملاحظات', send: 'ابعت الطلب على واتساب', copy: 'انسخ الطلب', copied: 'اتنسخ. الصقه في واتساب.', failed: 'حدد النص وانسخه.', need: 'اكتب الاسم ورقم الموبايل الأول.', nonum: 'رقم واتساب المحل لسه ما اتضافش.', hello: 'طلب جديد من موقع بسكوتة', less: 'أقل', more: 'أكتر', close: 'اقفل', loading: 'بنسخّن الفرن…' },
  en: { brand: 'Bascota', view: ['3D view', 'Walk', 'Plan'], cart: 'Your order', add: 'Add to order', added: 'Added', soon: 'Next batch soon', hintKey: 'Arrows or WASD to walk. Drag to look.', hintTouch: 'Drag to look around', empty: 'Still empty.', emptyP: 'Walk to the biscuit wall and tap anything that looks good.', go: 'Take me there', total: 'Total', sample: 'Sample prices.', name: 'Name', phone: 'Mobile number', how: 'Getting it', pick: 'Pick up', deliver: 'Delivery', addr: 'Address', date: 'Day', notes: 'Notes', send: 'Send order on WhatsApp', copy: 'Copy order', copied: 'Copied. Paste it into WhatsApp.', failed: 'Select the text and copy it.', need: 'Add your name and mobile number first.', nonum: 'The shop WhatsApp number is not set yet.', hello: 'New order from the Bascota site', less: 'One less', more: 'One more', close: 'Close', loading: 'Warming the oven…' },
};
