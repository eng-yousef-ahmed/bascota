import base64,re,subprocess,os
os.makedirs('dist',exist_ok=True)
subprocess.run('npx esbuild src/main.js --bundle --minify --format=iife --charset=utf8 --loader:.webp=dataurl --outfile=dist/app.js --log-level=warning',shell=True,check=True)
f=open('fonts.css').read()
ar=base64.b64encode(open('node_modules/@fontsource-variable/alexandria/files/alexandria-arabic-wght-normal.woff2','rb').read()).decode()
la=base64.b64encode(open('node_modules/@fontsource-variable/alexandria/files/alexandria-latin-wght-normal.woff2','rb').read()).decode()
for d,r in ((ar,'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F'),(la,'U+0000-00FF,U+2000-206F')):
    f+=f"\n@font-face{{font-family:'Alexandria';font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,{d}) format('woff2');unicode-range:{r}}}"
css=open('src/style.css').read(); body=open('src/body.html').read(); js=open('dist/app.js').read().replace('</script','<\\/script')
head='<meta charset="utf-8">\n<title>بسكوتة Bascota</title>\n<meta name="claude:search" content="Bascota home bakery website with an interactive 3D tour of cookies, waffles, desserts and cakes. Visitors walk the rooms, switch lights and send an order on WhatsApp. Arabic and English.">\n'
page=head+f'<style>{f}\n{css}</style>\n{body}\n<script>{js}</script>\n'
open('dist/page.html','w').write(page)
open('index.html','w').write('<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+head+f'<style>{f}\n{css}</style>\n</head>\n<body>\n{body}\n<script>{js}</script>\n</body>\n</html>\n')
print(len(page))
