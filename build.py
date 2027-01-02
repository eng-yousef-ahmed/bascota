import base64,re,subprocess,os,hashlib
os.makedirs('dist',exist_ok=True)
subprocess.run('npx esbuild src/boot.js --bundle --minify --format=iife --charset=utf8 --loader:.webp=dataurl --outfile=dist/app.js --log-level=warning',shell=True,check=True)
f=open('fonts.css').read()
ar=base64.b64encode(open('node_modules/@fontsource-variable/alexandria/files/alexandria-arabic-wght-normal.woff2','rb').read()).decode()
la=base64.b64encode(open('node_modules/@fontsource-variable/alexandria/files/alexandria-latin-wght-normal.woff2','rb').read()).decode()
for d,r in ((ar,'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F'),(la,'U+0000-00FF,U+2000-206F')):
    f+=f"\n@font-face{{font-family:'Alexandria';font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,{d}) format('woff2');unicode-range:{r}}}"
css=open('src/style.css').read(); body=open('src/body.html').read(); js=open('dist/app.js').read().replace('</script','<\\/script')
head='<meta charset="utf-8">\n<title>بسكوتة Bascota</title>\n<meta name="claude:search" content="Bascota home bakery website with an interactive 3D tour of cookies, waffles, desserts and cakes. Visitors walk the rooms, switch lights and send an order on WhatsApp. Arabic and English.">\n'
page=head+f'<style>{f}\n{css}</style>\n{body}\n<script>{js}</script>\n'
open('dist/page.html','w').write(page)
desc='مخبوزات وحلويات بيت: كوكيز وحلويات شرقية وكيك وتورت على ذوقك، والطلب على واتساب.'
og=f'<meta name="description" content="{desc}">\n<meta property="og:type" content="website">\n<meta property="og:title" content="بسكوتة Bascota">\n<meta property="og:description" content="{desc}">\n<meta property="og:url" content="https://bascota.netlify.app/">\n<meta property="og:image" content="https://bascota.netlify.app/share.jpg">\n<meta name="twitter:card" content="summary_large_image">\n'
og+='<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-192.png">\n<link rel="icon" href="icon-192.png">\n<meta name="theme-color" content="#4a1e0c">\n'
open('index.html','w').write('<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n'+og+'<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+head+f'<style>{f}\n{css}</style>\n</head>\n<body>\n{body}\n<script>{js}</script>\n</body>\n</html>\n')
# صفحة لوحة التحكم
subprocess.run('npx esbuild src/admin/admin.js --bundle --minify --format=iife --charset=utf8 --loader:.webp=dataurl --outfile=dist/admin.js --log-level=warning',shell=True,check=True)
ajs=open('dist/admin.js').read().replace('</script','<\\/script')
open('admin.html','w').write('<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<meta name="robots" content="noindex,nofollow">\n<title>لوحة تحكم بسكوتة</title>\n<style>'+f+'\n'+open('src/admin/admin.css').read()+'</style>\n</head>\n<body>\n<div id="app"></div>\n<div id="toast" role="status" hidden></div>\n<script>'+ajs+'</script>\n</body>\n</html>\n')
# ترويسات الأمان: السكربتات المسموحة هي اللي في الصفحتين بس (ببصمتها)
ah=base64.b64encode(hashlib.sha256(ajs.encode()).digest()).decode()
h=base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
open('_headers','w').write(f'''/*
  Content-Security-Policy: default-src 'none'; script-src 'sha256-{h}' 'sha256-{ah}'; style-src 'unsafe-inline'; img-src 'self' data: blob:; manifest-src 'self'; font-src data:; connect-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin-allow-popups
''')
print(len(page))
