// هوية المتجر: القيم الأصلية، وملف الهوية (JSON) بيغيّرها
export const BRAND = {
  name: { ar: 'بسكوتة', en: 'Bascota' },
  logo: '',
  colors: { cocoa: '#4a1e0c', cream: '#fbf3e4', butter: '#e8a22e', berry: '#d2452f', paper: '#efe3cd', ink: '#24140e', wall: '#f3e3c6', wood: '#c99663' },
  floors: ['#f8ecd4', '#eed7a8', '#f6e6d0', '#d99a72', '#efe9df', '#c9bdae', '#fbeae6', '#efc3c0'],
  signs: {
    cookies: { ar: 'طازة كل يوم', en: 'BAKED DAILY' }, oriental: { ar: 'حلويات شرقي', en: 'ORIENTAL' }, kitchen: { ar: 'مطبخ البيت', en: 'HOME KITCHEN' },
    pastries: { ar: 'المخبوزات', en: 'PASTRIES' }, desserts: { ar: 'وافل وكيك', en: 'DESSERTS' }, pay: { ar: 'الكاشير', en: 'PAY HERE' }, board: { ar: 'طالع من الفرن', en: 'FRESH TODAY' },
  },
};
export const num = hex => parseInt(hex.slice(1), 16);
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',');
