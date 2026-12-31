#!/usr/bin/env python3
"""يبني موظفين 3D من نموذج MakeHuman (CC0) + وشوش من الصور.
الاستخدام: build_people.py <makehuman/data> <photos-dir> <dir فيه node_modules/@mediapipe/face_mesh>"""
import json, base64, sys, io
import numpy as np, fast_simplification, cv2
from scipy.spatial import ConvexHull
from PIL import Image, ImageDraw, ImageFilter
from scipy.interpolate import RBFInterpolator
from face_landmarks import detect

D, PH, FM = sys.argv[1:4]
V = []; faces = {}; g = None
for line in open(D + '/3dobjs/base.obj'):
    p = line.split()
    if not p: continue
    if p[0] == 'v': V.append([float(a) for a in p[1:4]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f': faces.setdefault(g, []).append([int(a.split('/')[0]) - 1 for a in p[1:]])
V = np.array(V)
skel = json.load(open(D + '/rigs/default.mhskel')); W = json.load(open(D + '/rigs/default_weights.mhw'))['weights']

NAMES = 'hips spine chest neck head uarmL farmL handL uarmR farmR handR thighL shinL footL thighR shinR footR'.split()
PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15]
def reduce(b):
    while b:
        s = b[-1] if b.endswith(('.L', '.R')) else ''
        for pre, n in (('upperarm', 'uarm'), ('lowerarm', 'farm'), ('wrist', 'hand'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'foot')):
            if b.startswith(pre): return NAMES.index(n + s)
        if b.startswith(('root', 'pelvis', 'spine05')): return 0
        if b.startswith(('spine04', 'spine03')): return 1
        if b.startswith(('spine02', 'spine01', 'breast', 'clavicle', 'shoulder')): return 2
        if b.startswith('neck'): return 3
        if b == 'head': return 4
        b = skel['bones'][b]['parent']
    return 0
SW = np.zeros((len(V), len(NAMES)))
for bone, lst in W.items():
    k = reduce(bone)
    for i, w in lst: SW[i, k] += w

def target(v, name, k):
    for line in open(f'{D}/targets/macrodetails/{name}.target'):
        p = line.split()
        if p and p[0] != '#': v[int(p[0])] += k * np.array([float(a) for a in p[1:4]])

# (ملف الصورة، نوع الجسم، الطول)
CHARS = {
  'door':    ('dc360ec6', 'male-young', 1.74),
  'cashier': ('9cdd206e', 'female-young', 1.64),
  'baker':   ('fe717ca8', 'male-old', 1.72),
  'girl':    ('79f241af', 'female-young', 1.66),
  'rider':   ('eda1858b', 'male-young', 1.76),
  'server':  ('b90e3dd0', 'male-young', 1.75),
}
OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
def png(im):
    b = io.BytesIO(); im.save(b, 'PNG'); return b.getvalue()
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def render_head(v, c, S=3200, size=900):
    """رسمة أمامية للراس علشان نعرف مكان كل نقطة وش على النموذج"""
    T = tris(faces['body']); T = T[v[T, 1].mean(axis=1) > c[1] - .17]
    E = tris(faces['helper-l-eye'] + faces['helper-r-eye']); allT = np.concatenate([T, E]); N = normals(v, allT)
    P = np.stack([(v[:, 0] - c[0]) * S + size / 2, size / 2 - (v[:, 1] - c[1]) * S], axis=1)
    im = Image.new('RGB', (size, size), (90, 100, 110)); d = ImageDraw.Draw(im)
    light = np.array([.25, .35, .9]); light /= np.linalg.norm(light)
    eyes = set(E.ravel())
    for t in allT[np.argsort(v[allT, 2].mean(axis=1))]:
        k = .3 + .75 * max(0, float(N[t].mean(axis=0) @ light)); col = np.array([205, 150, 120])
        if t[0] in eyes:
            e = [p for p in eyecen if abs(p[0] - v[t[0], 0]) < .025]
            r = np.hypot(*(v[t, :2].mean(axis=0) - e[0][:2])) if e else 1
            col = np.array([50, 30, 20]) if r < .0065 else np.array([225, 220, 215])
        d.polygon([tuple(P[i]) for i in t], fill=tuple(int(min(255, x)) for x in col * k))
    return im
def b64(a): return base64.b64encode(a.tobytes()).decode()
def normals(P, T):
    n = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], f)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def tris(fl):
    T = []
    for f in fl:
        for i in range(1, len(f) - 1): T.append((f[0], f[i], f[i + 1]))
    return np.array(T)
out = {}
for name, (photo, kind, height) in CHARS.items():
    v = V.copy()
    for eth, k in (('caucasian', .5), ('african', .25), ('asian', .25)): target(v, f'{eth}-{kind}', k)
    body = tris(faces['body']); used = np.unique(body)
    lo, hi = v[used, 1].min(), v[used, 1].max(); s = height / (hi - lo)
    v = (v - [0, lo, 0]) * s
    J = lambda n: v[skel['joints'][n]].mean(axis=0)
    H = lambda b: J(skel['bones'][b]['head'])
    pivots = [ (H('upperleg01.L') + H('upperleg01.R')) / 2, H('spine04'), H('spine02'), H('neck01'), H('head'),
      H('upperarm01.L'), H('lowerarm01.L'), H('wrist.L'), H('upperarm01.R'), H('lowerarm01.R'), H('wrist.R'),
      H('upperleg01.L'), H('lowerleg01.L'), H('foot.L'), H('upperleg01.R'), H('lowerleg01.R'), H('foot.R') ]
    tips = {'L': J(skel['bones']['finger3-3.L']['tail']), 'R': J(skel['bones']['finger3-3.R']['tail'])}
    eyes = sorted([H('eye.L'), H('eye.R')], key=lambda p: p[0])   # صورة: الشمال = x أصغر
    mouth = np.mean([J(skel['bones'][b]['tail']) for b in skel['bones'] if b.startswith('oris')], axis=0)
    eyeY = (eyes[0][1] + eyes[1][1]) / 2
    global eyecen; eyecen = eyes
    dom = SW.argmax(axis=1)
    c = np.array([0, eyeY - .03, 0]); S, size = 3200, 900
    photo_im = Image.open(f'{PH}/{photo}-image.png').convert('RGB')
    # قص حوالين الراس وتكبير علشان الموديل يشوف الوش كويس
    boxes = {'door': (330, 250, 530, 450), 'cashier': (330, 120, 530, 320), 'baker': (335, 70, 535, 270), 'girl': (400, 250, 610, 460), 'rider': (335, 250, 535, 450)}
    if name in boxes: photo_im = photo_im.crop(boxes[name])
    photo_im = photo_im.resize((960, round(960 * photo_im.height / photo_im.width)), Image.LANCZOS)
    rh = render_head(v, c)
    mh, ph = detect(FM, [png(rh), png(photo_im)])
    assert mh and ph, 'مفيش وش: ' + name
    mh, ph = np.array(mh), np.array(ph)
    mhw = np.stack([(mh[:, 0] - size / 2) / S + c[0], (size / 2 - mh[:, 1]) / S + c[1], -mh[:, 2] / S], axis=1)
    pw = ph * [1, -1, -1]
    # محاذاة تشابه (دوران + تكبير + إزاحة) من الصورة لإحداثيات النموذج
    A, B = pw[:, :2] - pw[:, :2].mean(0), mhw[:, :2] - mhw[:, :2].mean(0)
    U, sig, Vt = np.linalg.svd(A.T @ B); R = U @ Vt; k = sig.sum() / (A ** 2).sum()
    target_xy = A @ R * k + mhw[:, :2].mean(0)
    tz = pw[:, 2] * k; tz += np.median(mhw[:, 2] - tz)
    disp = np.column_stack([target_xy - mhw[:, :2], np.clip(tz - mhw[:, 2], -.012, .012)])
    ring = np.array([[.13 * np.cos(t), eyeY - .03 + .17 * np.sin(t)] for t in np.linspace(0, 2 * np.pi, 40, endpoint=False)])
    warp = RBFInterpolator(np.vstack([mhw[:, :2], ring]), np.vstack([disp, np.zeros((40, 3))]), kernel='thin_plate_spline', smoothing=2e-5)
    def moved(q):
        d = warp(q[:, :2]); m = warp(q[:, :2] * [-1, 1]) * [-1, 1, 1]
        return .65 * d + .35 * m
    hv = np.flatnonzero((v[:, 1] > pivots[3][1] + .02) & (np.abs(v[:, 0]) < .14))
    wt = sm(eyes[0][2] - .11, eyes[0][2] - .05, v[hv, 2]) * sm(pivots[3][1] + .02, pivots[3][1] + .07, v[hv, 1])
    v = v.copy(); v[hv] += moved(v[hv]) * wt[:, None]
    lm3 = mhw[:, :2] + moved(np.column_stack([mhw[:, :2], mhw[:, 2]]))[:, :2]
    to_photo = RBFInterpolator(lm3, ph[:, :2], kernel='thin_plate_spline', smoothing=1e-7)
    px = np.full(len(v), -1e4); py = px.copy()
    q = to_photo(v[hv, :2]); px[hv], py[hv] = q[:, 0], q[:, 1]
    oval = ph[OVAL, :2]; oc = oval.mean(0); oval = oc + (oval - oc) * 1.04; fwid = np.ptp(oval[:, 0])
    a_, b_ = oval, np.roll(oval, -1, axis=0); pt = np.stack([px[hv], py[hv]], 1)[:, None, :]
    t_ = np.clip(((pt - a_) * (b_ - a_)).sum(2) / ((b_ - a_) ** 2).sum(1), 0, 1)
    dist = np.linalg.norm(pt - (a_ + t_[..., None] * (b_ - a_)), axis=2).min(1)
    cross = ((a_[:, 1] > pt[..., 1]) != (b_[:, 1] > pt[..., 1])) & (pt[..., 0] < (b_[:, 0] - a_[:, 0]) * (pt[..., 1] - a_[:, 1]) / (b_[:, 1] - a_[:, 1] + 1e-9) + a_[:, 0])
    dist = np.where(cross.sum(1) % 2 == 1, dist, -dist)
    N = normals(v, body)
    fw = np.zeros(len(v)); fw[hv] = sm(-.04 * fwid, .07 * fwid, dist) * sm(.05, .4, N[hv, 2]) * (v[hv, 2] > eyes[0][2] - .085)
    oc_world = lm3[OVAL].mean(0)
    inside = np.zeros(len(v), bool); inside[hv] = (dist > .02 * fwid) & (v[hv, 2] > eyes[0][2] - .07)
    # قص الوش من الصورة
    side = max(np.ptp(oval[:, 0]), np.ptp(oval[:, 1])) * 1.3; x0, y0 = oc - side / 2
    crop_im = photo_im.crop((int(x0), int(y0), int(x0 + side), int(y0 + side)))
    px = (px - int(x0)) / int(side); py = (py - int(y0)) / int(side)
    pa = np.array(photo_im)
    cheek = np.concatenate([pa[int(y) - 5: int(y) + 5, int(x) - 5: int(x) + 5].reshape(-1, 3) for x, y in ph[[50, 280, 205, 425], :2]])
    skin = '#%02x%02x%02x' % tuple(int(c) for c in np.median(cheek, axis=0))
    tex = crop_im.resize((512, 512), Image.LANCZOS)
    if side < 300:   # صورة صغيرة: تنعيم البقع من غير ما الملامح تضيع
        yc = cv2.cvtColor(np.array(tex), cv2.COLOR_RGB2YCrCb)
        yc[..., 0] = cv2.bilateralFilter(cv2.bilateralFilter(yc[..., 0], 11, 30, 7), 9, 22, 5)
        yc[..., 1:] = cv2.GaussianBlur(yc[..., 1:], (0, 0), 7)
        tex = Image.fromarray(cv2.cvtColor(yc, cv2.COLOR_YCrCb2RGB))
    buf = io.BytesIO(); tex.filter(ImageFilter.UnsharpMask(2, 20, 3)).save(buf, 'WEBP', quality=90)

    N_all = normals(v, tris([f for k in ('body', 'helper-l-eye', 'helper-r-eye', 'helper-skirt') for f in faces[k]]))
    waist = pivots[1][1] - .02; neck = pivots[3][1]; knee = pivots[12][1] - .04
    female = 'female' in kind; hijab = name == 'cashier'
    hatted = name in ('cashier', 'baker', 'girl', 'server')
    off = {'shirt': .012, 'pants': .018, 'shoes': .016, 'hair': .007, 'hijab': .017, 'skin': 0, 'face': 0, 'hat': .026 if name != 'baker' else .017}
    groups = []
    def add(key, P, T2, top, w, uv=None, fwv=None):
        w = w / w.sum(axis=1, keepdims=True); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(axis=1)
        gr = {'m': key, 'p': b64(np.round(P * 10000).astype('<i2')), 'i': b64(T2.astype('<u2')), 'si': b64(top.astype('u1')), 'sw': b64(wi.astype('u1'))}
        if uv is not None:
            gr['uv'] = b64(np.round(np.clip(uv, -1, 2) * 10000).astype('<i2')); gr['fw'] = b64(np.round(fwv * 255).astype('u1'))
        groups.append(gr)
    def tube(key, path, src_ids, r, closed, smooth=40):
        path = np.array(path, float)
        for _ in range(smooth):
            q = path.copy(); q[1:-1] = .5 * path[1:-1] + .25 * (path[:-2] + path[2:])
            if closed: q[0] = .5 * path[0] + .25 * (path[-1] + path[1]); q[-1] = .5 * path[-1] + .25 * (path[-2] + path[0])
            path = q
        n = len(path); P = []; T = []; S = []; K = 6
        for i in range(n):
            t = path[(i + 1) % n if closed else min(i + 1, n - 1)] - path[(i - 1) % n if closed else max(i - 1, 0)]; t /= np.linalg.norm(t) + 1e-12
            a = np.cross(t, [0, 0, 1] if abs(t[2]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(t, a)
            for k in range(K):
                an = 2 * np.pi * k / K; P.append(path[i] + r * (np.cos(an) * a + np.sin(an) * b)); S.append(SW[src_ids[i]])
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            for k in range(K):
                a0, a1, b0, b1 = i * K + k, i * K + (k + 1) % K, j * K + k, j * K + (k + 1) % K
                T += [(a0, a1, b0), (a1, b1, b0)]
        top, w = skin4(np.array(S)); add(key, np.array(P), np.array(T), top, w)
    def loops(edges_):
        adj_ = {}
        for a, b in edges_: adj_.setdefault(a, []).append(b); adj_.setdefault(b, []).append(a)
        seen = set(); out_ = []
        for start in sorted(adj_, key=lambda k: len(adj_[k]) != 1):
            if start in seen: continue
            path = [start]; seen.add(start)
            while True:
                nxt = [x for x in adj_[path[-1]] if x not in seen]
                if not nxt: break
                path.append(nxt[0]); seen.add(nxt[0])
            if len(path) > 7: out_.append((path, path[0] in adj_[path[-1]]))
        return out_
    def skin4(S):
        S = S.copy(); S[S.sum(axis=1) == 0, 0] = 1
        top = np.argsort(-S, axis=1)[:, :4]; return top, np.take_along_axis(S, top, axis=1)
    def nearest(P, ids): return ids[np.array([np.argmin(((v[ids] - q) ** 2).sum(axis=1)) for q in P])]

    # الجسم: الراس والباقي بيتبسطوا لوحدهم (الوصلة مستخبية في الرقبة)، والأقسام بتشترك في نفس النقط
    cen0 = v[body].mean(axis=1)
    for region, keep in (('head', .92), ('body', .42)):
        sel = body[cen0[:, 1] > neck - .005] if region == 'head' else body[cen0[:, 1] <= neck + .008]
        ids, inv = np.unique(sel, return_inverse=True); T = inv.reshape(-1, 3)
        P, T = fast_simplification.simplify(v[ids].astype(np.float32), T.astype(np.int32), 1 - keep)
        P = P.astype(float); src = nearest(P, ids)
        cen = P[T].mean(axis=1); fdom = np.array([np.bincount(dom[src[t]], minlength=17).argmax() for t in T])
        ffw = fw[src][T].mean(axis=1)
        part = np.full(len(T), 'shirt', dtype=object)
        for i in range(len(T)):
            b = fdom[i]; x, y, z = cen[i]
            if b in (13, 16) or y < .1: part[i] = 'shoes'
            elif y < waist and b not in (5, 6, 7, 8, 9, 10): part[i] = 'pants'
            elif b in (7, 10): part[i] = 'skin'
            elif b in (6, 9): part[i] = 'shirt' if hijab else 'skin'
            elif b == 4 or (b == 3 and y > neck + .03):
                if hatted and y > eyeY + .068 - (0 if hijab else .9 * max(0, pivots[4][2] + .05 - z)) and not (abs(x) > .062 and y < eyeY + .05): part[i] = 'hat'
                elif inside[src[T[i]]].sum() >= 2 or (not hijab and ffw[i] > .03): part[i] = 'face'
                elif hijab: part[i] = 'hijab'
                elif b == 4 and (y > eyeY + .045 or (z < pivots[4][2] + .01 and y > eyeY - (.09 if female else .02))): part[i] = 'hair'
                else: part[i] = 'face'
            elif b == 3: part[i] = 'hijab' if hijab else 'face'
        # تنعيم التقسيم وحدود الأقسام
        edges = {}
        for i, t in enumerate(T):
            for k in range(3): edges.setdefault(tuple(sorted((t[k], t[(k + 1) % 3]))), []).append(i)
        adj = [[] for _ in T]
        for f in edges.values():
            if len(f) == 2: adj[f[0]].append(f[1]); adj[f[1]].append(f[0])
        for _ in range(3):
            new = part.copy()
            for i, n in enumerate(adj):
                l = [part[j] for j in n]
                if len(l) >= 2:
                    best = max(set(l), key=l.count)
                    if best != part[i] and l.count(best) >= 2: new[i] = best
            part = new
        border = {}
        for (a, b2), f in edges.items():
            if len(f) == 2 and part[f[0]] != part[f[1]]:
                border.setdefault(a, []).append(b2); border.setdefault(b2, []).append(a)
        for _ in range(8):
            Q = P.copy()
            for a, n in border.items():
                if len(n) == 2: Q[a] = .5 * P[a] + .25 * (P[n[0]] + P[n[1]])
            P = Q
        nn = normals(P, T)
        vo = np.zeros(len(P)); cnt = np.zeros(len(P))
        for i, t in enumerate(T): vo[t] += off[part[i]]; cnt[t] += 1
        Po = P + nn * (vo / np.maximum(cnt, 1))[:, None]
        for key, pair, r in (('hat', None, .0035), ('shirt', 'skin', .0065)):
            es = [e for e, f in edges.items() if len(f) == 2 and part[f[0]] != part[f[1]] and key in (part[f[0]], part[f[1]]) and (pair is None or pair in (part[f[0]], part[f[1]]))]
            for path, closed in loops(es): tube(key, Po[path], src[path], r, closed)
        for key in off:
            if key == 'shoes': continue
            Tk = T[part == key]
            if not len(Tk): continue
            u, inv = np.unique(Tk, return_inverse=True)
            top, w = skin4(SW[src[u]])
            uv = fwv = None
            if key == 'face': uv = np.stack([px[src[u]], 1 - py[src[u]]], axis=1); fwv = fw[src[u]]
            add(key, Po[u], inv.reshape(-1, 3), top, w, uv, fwv)
    if hijab:
        rim = []; ids_ = []
        for x, y in oc_world + (lm3[OVAL] - oc_world) * 1.08:
            near_ = hv[(np.hypot(v[hv, 0] - x, v[hv, 1] - y) < .014)]
            if not len(near_): near_ = hv[[np.argmin(np.hypot(v[hv, 0] - x, v[hv, 1] - y) - v[hv, 2])]]
            i_ = near_[np.argmax(v[near_, 2])]; rim.append((x, y, v[i_, 2] + .004)); ids_.append(i_)
        tube('hijab', rim, ids_, .0095, True, 4)
    # عينين
    ey = tris(faces['helper-l-eye'] + faces['helper-r-eye']); u, inv = np.unique(ey, return_inverse=True)
    top, w = skin4(SW[u]); add('face', v[u], inv.reshape(-1, 3), top, w, np.stack([px[u], 1 - py[u]], axis=1), np.ones(len(u)))
    used = np.unique(body)
    # جزمة: غلاف ناعم حوالين كل قدم
    feet = used[v[used, 1] < .115]
    for side in (1, -1):
        ids = feet[v[feet, 0] * side > 0]; h = ConvexHull(v[ids])
        u, inv = np.unique(h.simplices, return_inverse=True); T = inv.reshape(-1, 3); P = v[ids][u]; c = P.mean(axis=0)
        for i, t in enumerate(T):
            if np.dot(np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]), P[t].mean(axis=0) - c) < 0: T[i] = t[::-1]
        P = c + (P - c) * [1.12, 1.04, 1.04]; P[:, 1] = np.maximum(P[:, 1], 0)
        top, w = skin4(SW[ids[u]]); add('shoes', P, T, top, w)
    # مريلة: قماشة ملسا بتلف على قدام الجسم من الصدر لحد الركبة
    if name != 'rider':
        sk = np.unique(tris(faces['helper-skirt']))
        torso = used[np.isin(dom[used], (0, 1, 2, 3, 11, 14))]
        cloudp = v[np.concatenate([torso, sk[v[sk, 1] > knee - .05]])]
        top_y = pivots[2][1] + .1; hw = .115 if female else .135
        def surf(xs, ys, lift):
            Z = np.full((len(ys), len(xs[0])), np.nan)
            for r, y in enumerate(ys):
                for c, x in enumerate(xs[r]):
                    m = (np.abs(cloudp[:, 0] - x) < .035) & (np.abs(cloudp[:, 1] - y) < .035)
                    if m.any(): Z[r, c] = cloudp[m, 2].max()
            for r in range(len(Z)):
                ok = ~np.isnan(Z[r])
                Z[r] = np.interp(np.arange(len(Z[r])), np.flatnonzero(ok), Z[r][ok]) if ok.any() else Z[r - 1]
            base = Z.copy()
            for _ in range(5):
                q = np.pad(Z, 1, mode='edge')
                Z = np.maximum(base, (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:] + 4 * q[1:-1, 1:-1]) / 8)
            return np.stack([np.array(xs), np.repeat(np.array(ys)[:, None], len(xs[0]), 1), Z + lift], axis=2)
        def sheet(G):
            R, C = G.shape[:2]; P = G.reshape(-1, 3); T = []
            for r in range(R - 1):
                for c in range(C - 1):
                    i = r * C + c; T += [(i, i + C, i + 1), (i + 1, i + C, i + C + 1)]
            S = np.zeros((len(P), len(NAMES)))
            for i, (x, y, z) in enumerate(P):
                if y < waist:
                    t = .8 * min(1, (waist - y) / (waist - knee)); l = min(1, max(0, .5 + x / .14))
                    S[i, 0] = 1 - t; S[i, 11] = t * l; S[i, 14] = t * (1 - l)
                else:
                    S[i] = SW[torso[np.argmin((v[torso, 0] - x) ** 2 + (v[torso, 1] - y) ** 2 - .05 * v[torso, 2])]]
            top, w = skin4(S); add('apron', P, np.array(T), top, w)
        rows = np.linspace(top_y, knee, 34)
        width = [hw if y > waist + .06 else hw + (.2 - hw) * min(1, (waist + .06 - y) / .14) for y in rows]
        sheet(surf([np.linspace(-w_, w_, 17) for w_ in width], rows, .032))
        # حزام وحمالتين
        belt = np.linspace(waist + .075, waist + .025, 3)
        sheet(surf([np.linspace(-.175, .175, 19)] * 3, belt, .04))
        for side in (1, -1):
            ys = np.linspace(neck + .005, top_y - .01, 9)
            xs = [np.array([-.016, 0, .016]) + side * (.055 + (hw - .075) * k) for k in np.linspace(0, 1, 9)]
            sheet(surf(xs, ys, .03))
    near = v[used]; band = near[(np.abs(near[:, 0]) < .05) & (np.abs(near[:, 1] - (pivots[2][1] + .03)) < .03)]
    head = v[np.unique(body)[dom[np.unique(body)] == 4]]
    out[name] = {
      'pivots': [[round(float(a), 4) for a in p] for p in pivots], 'parents': PARENT,
      'tip': {k: [round(float(a), 4) for a in t] for k, t in tips.items()},
      'badge': [0, round(float(pivots[2][1] + .03), 4), round(float(band[:, 2].max() + .044), 4)],
      'head': {'top': round(float(head[:, 1].max()), 4), 'eye': round(float(eyeY), 4), 'cz': round(float((head[:, 2].max() + head[:, 2].min()) / 2), 4),
               'rx': round(float(np.abs(head[head[:, 1] > eyeY, 0]).max()), 4), 'rz': round(float((head[head[:, 1] > eyeY, 2].max() - head[head[:, 1] > eyeY, 2].min()) / 2), 4)},
      'skin': skin, 'face': 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode(), 'groups': groups }
    print(name, skin, len(json.dumps(out[name])) // 1024, 'KB')
json.dump(out, open('src/people/people.json', 'w'), separators=(',', ':'))
