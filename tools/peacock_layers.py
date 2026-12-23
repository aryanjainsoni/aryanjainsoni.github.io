# Chitrashala's peacock: Aryan's image (green background) -> a tail layer and a body layer, each with colour + alpha, a normal map and a height map.
# Run from the repo root (needs node, numpy, scipy):  python3 tools/peacock_layers.py ~/Documents/Ascent_Gallery/museum/peacock-master.webp
import subprocess, sys, os, tempfile, numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import cg
SRC, OUT, T = sys.argv[1], 'public/images/gallery/', tempfile.mkdtemp()
X0, Y0, CW, CH, K = 52, 84, 920, 872, 1.6   # crop of the 1024 master, and the enlargement
W, H = int(CW * K), int(CH * K)
def node(code): subprocess.run(['node', '-e', "const s=require('sharp');(async()=>{" + code + "})()"], check=True)
node(f"await s('{SRC}').extract({{left:{X0},top:{Y0},width:{CW},height:{CH}}}).resize({W},{H},{{kernel:'lanczos3'}}).removeAlpha().raw().toBuffer().then(b=>require('fs').writeFileSync('{T}/in.raw',b))")
im = np.fromfile(T + '/in.raw', np.uint8).reshape(H, W, 3).astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); mx, my = xx / K + X0, yy / K + Y0      # master coordinates
R, G, B = im[..., 0], im[..., 1], im[..., 2]
a = 1 - np.clip((G - np.maximum(R, B) - 45) / 75, 0, 1); a[(mx > 800) & (my > 830)] = 0   # the corner outside the bird
edge = nd.minimum_filter(a, 9) < 0.98; G[edge] = np.minimum(G, np.maximum(R, B) * 0.98 + 2)[edge]; im[..., 1] = G
def poly(pts):   # points read off a 3x close-up that starts at (380, 390)
    p = [(x / 3 + 380, y / 3 + 390) for x, y in pts]; m = np.zeros((H, W), bool); n = len(p)
    for i in range(n):
        (x1, y1), (x2, y2) = p[i], p[(i + 1) % n]
        if y1 != y2: m ^= ((my >= min(y1, y2)) & (my < max(y1, y2)) & (mx < (x2 - x1) * (my - y1) / (y2 - y1) + x1))
    return m
core = poly([(322,520),(320,400),(328,300),(345,255),(385,228),(430,222),(480,243),(507,285),(517,312),(542,348),(550,398),(530,384),(505,369),(470,371),(440,388),(430,412),(432,480),(456,560),(492,660),(522,740),(562,810),(592,870),(612,960),(606,1060),(582,1160),(566,1235),(540,1335),(538,1500),(720,1600),(720,1709),(60,1709),(60,1600),(260,1500),(262,1335),(236,1235),(222,1160),(200,1060),(198,960),(212,880),(240,805),(275,760),(300,700),(318,620)])
wings = poly([(240,805),(195,793),(150,828),(110,890),(94,960),(94,1340),(236,1340),(236,1235),(222,1160),(200,1060),(198,960)]) | poly([(562,810),(608,793),(652,825),(687,890),(704,960),(704,1340),(560,1340),(566,1235),(582,1160),(606,1060),(612,960),(592,870)])
crest = poly([(380,230),(325,172),(292,168),(286,140),(300,112),(330,86),(370,68),(410,64),(455,82),(466,104),(446,124),(434,224)])
back = poly([(322,360),(260,395),(205,480),(168,560),(190,700),(225,830),(580,830),(610,700),(628,560),(585,460),(540,400),(440,370)])
def dome(mask, s=4):   # inflate a flat shape: solve -laplace(u) = 1, so a leg becomes a half cylinder and the chest a half egg
    m = mask[::s, ::s]; idx = -np.ones(m.shape, int); idx[m] = np.arange(m.sum()); y, x = np.nonzero(m); n = len(y); r, c, v = [np.arange(n)], [np.arange(n)], [np.full(n, 4.)]
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        q = idx[np.clip(y + dy, 0, m.shape[0] - 1), np.clip(x + dx, 0, m.shape[1] - 1)]; ok = q >= 0; r.append(np.arange(n)[ok]); c.append(q[ok]); v.append(np.full(ok.sum(), -1.))
    u, _ = cg(coo_matrix((np.concatenate(v), (np.concatenate(r), np.concatenate(c))), shape=(n, n)).tocsr(), np.ones(n), maxiter=1500); z = np.zeros(m.shape, np.float32); z[m] = np.sqrt(np.maximum(0, 2.6 * u)) * s / K
    return np.maximum(0, nd.zoom(z, (H / m.shape[0], W / m.shape[1]), order=1))[:H, :W]
solid = a > 0.5; hc, hw = dome(core & solid), dome(wings & solid)
body = nd.gaussian_filter(np.maximum(np.maximum(hc, hw * 0.8), np.where(crest, 7, 0)), 3.2)   # in master pixels
lum = im @ np.array([.3, .59, .11], np.float32); fine = nd.gaussian_filter(lum, 1.1) - nd.gaussian_filter(lum, 9)
tail = nd.gaussian_filter(lum, 3) / 255 * 9 + nd.gaussian_filter(dome(back) * 0.32, 5)
def save(name, rgb, alpha, height, detail, top):
    h = height * K + fine * detail; gy, gx = np.gradient(h); n = np.dstack([-gx, gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8).tofile(T + '/c.raw'); ((n * .5 + .5) * 255).astype(np.uint8).tofile(T + '/n.raw'); (np.clip(height / top, 0, 1) * 255).astype(np.uint8).tofile(T + '/h.raw')
    r = lambda f, c: f"s(require('fs').readFileSync('{T}/{f}.raw'),{{raw:{{width:{W},height:{H},channels:{c}}}}})"
    node(f"await {r('c',4)}.webp({{quality:88,alphaQuality:95}}).toFile('{OUT}peacock-{name}.webp');await {r('n',3)}.resize({W*3//4}).webp({{quality:86}}).toFile('{OUT}peacock-{name}-n.webp');await {r('h',1)}.resize(368).webp({{quality:92}}).toFile('{OUT}peacock-{name}-h.webp')")
m = np.clip(nd.gaussian_filter((core | wings | crest).astype(np.float32), 0.9) * 1.6 - 0.3, 0, 1)
save('body', im, a * m, body, 0.05, 80)
shade = 1 - 0.62 * np.clip(nd.gaussian_filter(np.roll(m * a, (16, 10), (0, 1)), 15) * 1.3, 0, 1); deep = nd.minimum_filter(m, 13)[..., None]
legs = (my > 390 + 1000 / 3) & (np.abs(mx - 512) < 108)   # under the bird there is no tail
save('tail', (im * (1 - deep) + np.array([46, 34, 24]) * deep) * shade[..., None], np.where(legs, 0, a), tail, 0.07, 40)
print(W, H, body.max(), tail.max())
