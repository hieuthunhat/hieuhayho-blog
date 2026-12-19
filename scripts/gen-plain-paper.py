# Generates client/public/textures/plain-paper.jpg (home page paper). Python stdlib only:
#   python3 scripts/gen-plain-paper.py /tmp/plain.png && sips -s format jpeg -s formatOptions 88 /tmp/plain.png --out client/public/textures/plain-paper.jpg
# Plain paper, seamlessly tileable: cream base, cloudy formation, fine grain, faint fibres.
import math, random, struct, sys, zlib
N = 512
BASE = (242, 229, 202)
random.seed(1219)

def periodic_noise(cells, amp):
    g = [[random.uniform(-1, 1) for _ in range(cells)] for _ in range(cells)]
    out = [[0.0] * N for _ in range(N)]
    s = N / cells
    for y in range(N):
        fy = y / s; y0 = int(fy) % cells; y1 = (y0 + 1) % cells; ty = fy - int(fy); ty = ty * ty * (3 - 2 * ty)
        row = out[y]
        for x in range(N):
            fx = x / s; x0 = int(fx) % cells; x1 = (x0 + 1) % cells; tx = fx - int(fx); tx = tx * tx * (3 - 2 * tx)
            a = g[y0][x0] + (g[y0][x1] - g[y0][x0]) * tx
            b = g[y1][x0] + (g[y1][x1] - g[y1][x0]) * tx
            row[x] = (a + (b - a) * ty) * amp
    return out

layers = [periodic_noise(4, 1.6), periodic_noise(16, 2.2), periodic_noise(64, 1.6)]
lum = [[layers[0][y][x] + layers[1][y][x] + layers[2][y][x] + random.gauss(0, 1.7) for x in range(N)] for y in range(N)]

# Fibres: short, gently curved, a shade lighter or darker, wrapping at the tile's edges.
for _ in range(260):
    x, y = random.uniform(0, N), random.uniform(0, N)
    a = random.uniform(0, math.pi)
    length = random.uniform(8, 34)
    bend = random.uniform(-0.012, 0.012)
    tone = random.choice((-1, 1)) * random.uniform(1.2, 2.8)
    for i in range(int(length * 2)):
        a += bend
        x += math.cos(a) * 0.5; y += math.sin(a) * 0.5
        lum[int(y) % N][int(x) % N] += tone

rows = []
for y in range(N):
    r = bytearray([0])
    for x in range(N):
        v = lum[y][x]
        # Darker spots lean warmer, as paper does.
        r += bytes(max(0, min(255, round(c + v * k))) for c, k in zip(BASE, (1.0, 1.05, 1.25)))
    rows.append(bytes(r))
raw = b''.join(rows)
def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', N, N, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
open(sys.argv[1], 'wb').write(png)
