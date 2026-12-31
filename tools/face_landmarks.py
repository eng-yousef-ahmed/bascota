#!/usr/bin/env python3
"""468 نقطة للوش بموديل MediaPipe المجاني.
الاستخدام: face_landmarks.py <dir فيه node_modules/@mediapipe/face_mesh> <image>... (يطبع JSON)"""
import sys, json, base64, os, functools, threading, http.server
from playwright.sync_api import sync_playwright

PAGE = b'''<script src="node_modules/@mediapipe/face_mesh/face_mesh.js"></script><script>
window.det=async u=>{const fm=new FaceMesh({locateFile:f=>'node_modules/@mediapipe/face_mesh/'+f});
fm.setOptions({maxNumFaces:1,refineLandmarks:false,minDetectionConfidence:.3});
let got;fm.onResults(r=>got=r.multiFaceLandmarks&&r.multiFaceLandmarks[0]);
const i=new Image();i.src=u;await i.decode();await fm.send({image:i});await fm.send({image:i});await fm.close();
return got?got.map(p=>[p.x*i.width,p.y*i.height,p.z*i.width]):null};</script>'''

def detect(root, images):
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self):
            if self.path != '/i.html': return super().do_GET()
            self.send_response(200); self.send_header('Content-Type', 'text/html'); self.end_headers(); self.wfile.write(PAGE)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=root))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        g = b.new_page(); g.goto(f'http://127.0.0.1:{srv.server_port}/i.html')
        for png in images:
            out.append(g.evaluate('u=>det(u)', 'data:image/png;base64,' + base64.b64encode(png).decode()))
    srv.shutdown()
    return out

if __name__ == '__main__':
    print(json.dumps(detect(sys.argv[1], [open(f, 'rb').read() for f in sys.argv[2:]])))
