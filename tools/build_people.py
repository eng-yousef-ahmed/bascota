#!/usr/bin/env python3
"""يبني موظفين 3D من نموذج MakeHuman (CC0) + وشوش من الصور.
الاستخدام: build_people.py <makehuman/data> <photos-dir>"""
import json, base64, sys, io
import numpy as np, fast_simplification
from scipy.spatial import ConvexHull
from PIL import Image

D, PH = sys.argv[1], sys.argv[2]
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

# الوش: (ملف الصورة، مربع القص، عين شمال، عين يمين، بق) بإحداثيات قص 480
CHARS = {
  'door':    ('dc360ec6', (340, 270, 510, 440), (170, 125), (313, 125), (242, 258), 'male-young', 1.74),
  'cashier': ('9cdd206e', (350, 140, 510, 300), (170, 140), (318, 138), (248, 280), 'female-young', 1.64),
  'baker':   ('fe717ca8', (355, 90, 515, 250), (167, 213), (305, 212), (232, 345), 'male-old', 1.72),
  'girl':    ('79f241af', (420, 270, 590, 440), (100, 160), (262, 158), (188, 328), 'female-young', 1.66),
  'rider':   ('eda1858b', (345, 270, 525, 450), (183, 99), (328, 101), (250, 247), 'male-young', 1.76),
}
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
for name, (photo, crop, eL, eR, mo, kind, height) in CHARS.items():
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
    N = normals(v, body)
    eyeY = (eyes[0][1] + eyes[1][1]) / 2; eyeX = (eyes[0][0] + eyes[1][0]) / 2
    pe = np.array([(eL[0] + eR[0]) / 2, (eL[1] + eR[1]) / 2]); d = eR[0] - eL[0]; m = mo[1] - pe[1]
    sx = d / (eyes[1][0] - eyes[0][0]); sy = m / (eyeY - mouth[1])
    px = pe[0] + (v[:, 0] - eyeX) * sx; py = pe[1] - (v[:, 1] - eyeY) * sy
    # وزن الصورة على الوش: بيضاوي ناعم، وعلى الأسطح اللي باصة لقدام بس
    r = np.sqrt(((px - pe[0]) / (.98 * d)) ** 2 + ((py - (pe[1] + .5 * m)) / np.where(py < pe[1] + .5 * m, .5 * m + .58 * d, 1.12 * m)) ** 2)
    sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    front = sm(.05, .45, N[:, 2]) * (v[:, 2] > eyes[0][2] - .085)
    fw = (1 - sm(.82, 1.12, r)) * front
    crop_im = Image.open(f'{PH}/{photo}-image.png').convert('RGB').crop(crop).resize((480, 480), Image.LANCZOS)
    a = np.array(crop_im)
    cheek = np.concatenate([a[int(pe[1] + .45 * m) - 8: int(pe[1] + .45 * m) + 8, int(x) - 8: int(x) + 8].reshape(-1, 3) for x in (eL[0] - 8, eR[0] + 8)])
    skin = '#%02x%02x%02x' % tuple(int(c) for c in np.median(cheek, axis=0))
    buf = io.BytesIO(); crop_im.resize((384, 384), Image.LANCZOS).save(buf, 'WEBP', quality=88)

    dom = SW.argmax(axis=1)
    N_all = normals(v, tris([f for k in ('body', 'helper-l-eye', 'helper-r-eye', 'helper-skirt') for f in faces[k]]))
    waist = pivots[1][1] - .02; neck = pivots[3][1]; knee = pivots[12][1] - .04
    female = 'female' in kind; hijab = name == 'cashier'
    hatted = name in ('cashier', 'baker', 'girl')
    off = {'shirt': .012, 'pants': .018, 'shoes': .016, 'hair': .007, 'hijab': .017, 'skin': 0, 'face': 0, 'hat': .026 if name != 'baker' else .017}
    groups = []
    def add(key, P, T2, top, w, uv=None, fwv=None):
        w = w / w.sum(axis=1, keepdims=True); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(axis=1)
        gr = {'m': key, 'p': b64(np.round(P * 10000).astype('<i2')), 'i': b64(T2.astype('<u2')), 'si': b64(top.astype('u1')), 'sw': b64(wi.astype('u1'))}
        if uv is not None:
            gr['uv'] = b64(np.round(np.clip(uv, -1, 2) * 10000).astype('<i2')); gr['fw'] = b64(np.round(fwv * 255).astype('u1'))
        groups.append(gr)
    def skin4(S):
        S = S.copy(); S[S.sum(axis=1) == 0, 0] = 1
        top = np.argsort(-S, axis=1)[:, :4]; return top, np.take_along_axis(S, top, axis=1)
    def nearest(P, ids): return ids[np.array([np.argmin(((v[ids] - q) ** 2).sum(axis=1)) for q in P])]

    # الجسم: الراس والباقي بيتبسطوا لوحدهم (الوصلة مستخبية في الرقبة)، والأقسام بتشترك في نفس النقط
    cen0 = v[body].mean(axis=1)
    for region, keep in (('head', .7), ('body', .42)):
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
                elif ffw[i] > .03: part[i] = 'face'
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
        for key in off:
            if key == 'shoes': continue
            Tk = T[part == key]
            if not len(Tk): continue
            u, inv = np.unique(Tk, return_inverse=True)
            top, w = skin4(SW[src[u]])
            uv = fwv = None
            if key == 'face': uv = np.stack([px[src[u]] / 480, 1 - py[src[u]] / 480], axis=1); fwv = fw[src[u]]
            add(key, Po[u], inv.reshape(-1, 3), top, w, uv, fwv)
    # عينين
    ey = tris(faces['helper-l-eye'] + faces['helper-r-eye']); u, inv = np.unique(ey, return_inverse=True)
    top, w = skin4(SW[u]); add('face', v[u], inv.reshape(-1, 3), top, w, np.stack([px[u] / 480, 1 - py[u] / 480], axis=1), np.ones(len(u)))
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
