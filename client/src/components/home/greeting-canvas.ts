import { clamp, ease, lerp, range } from '@/lib/scroll-stage';

type Line = { word: string; x: number; base: number; width: number; bounds: number[] };
type Dot = { x: number; y: number; startX: number; startY: number; delay: number; blue: boolean };

/** Seconds since mount and the independent scroll timeline drive the same word layout. */
export function createGreetingCanvas(canvas: HTMLCanvasElement, opts: { word: string }): {
  draw(t: number, sp: number): void;
  resize(): void;
} | null {
  const ctx = canvas.getContext('2d');
  const mask = document.createElement('canvas');
  const ink = mask.getContext('2d');
  if (!ctx || !ink) return null;
  let width = 1, height = 1, fs = 1, xh = 1, asc = 1, accent = 1, step = 5;
  let lines: Line[] = [], dots: Dot[] = [];
  let stop = { x: 0, y: 0, w: 1, h: 1 };
  const font = () => `700 ${fs}px "Geist Variable", sans-serif`;

  function resize() {
    if (!ctx || !ink) return;
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const words = width <= 560 ? opts.word.split(' ') : [opts.word];
    fs = Math.min(width * (words.length > 1 ? 0.32 : 0.2), height * 0.36);
    ctx.font = font();
    while (Math.max(...words.map((word) => ctx.measureText(word + '.').width)) > width * 0.86) {
      fs *= 0.95;
      ctx.font = font();
    }
    xh = ctx.measureText('x').actualBoundingBoxAscent || fs * 0.5;
    asc = ctx.measureText('h').actualBoundingBoxAscent || fs * 0.75;
    accent = ctx.measureText('à').actualBoundingBoxAscent || fs * 0.8;
    lines = words.map((word, index) => {
      const last = index === words.length - 1;
      const textWidth = ctx.measureText(word).width;
      const x = (width - textWidth - (last ? ctx.measureText('.').width : 0)) / 2;
      return { word, x, width: textWidth,
        base: height * 0.46 + xh / 2 + (index - (words.length - 1) / 2) * fs * 1.08,
        bounds: Array.from({ length: word.length + 1 }, (_, i) => x + ctx.measureText(word.slice(0, i)).width),
      };
    });
    const last = lines[lines.length - 1];
    const m = ctx.measureText('.');
    stop = { x: last.x + last.width - m.actualBoundingBoxLeft,
      y: last.base - m.actualBoundingBoxAscent,
      w: Math.max(1, m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
      h: Math.max(1, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) };
    // Sample the word once. Every animation layer uses these exact metrics.
    mask.width = Math.ceil(width); mask.height = Math.ceil(height);
    ink.font = font();
    lines.forEach((line) => ink.fillText(line.word, line.x, line.base));
    const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
    step = Math.max(5, Math.round(fs / 24));
    dots = [];
    for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
      if (pixels[(y * mask.width + x) * 4 + 3] > 140) {
        dots.push({ x, y, startX: 20 + 40 * Math.floor(Math.random() * width / 40),
          startY: height + 40 + Math.random() * height * 0.6, delay: Math.random(), blue: Math.random() < 0.1 });
      }
    }
  }

  function rule(x: number, y: number, endX: number, endY: number) {
    if (!ctx) return;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(endX, endY); ctx.stroke();
  }

  function blueprint(progress: number, opacity: number) {
    if (!ctx) return;
    ctx.save(); ctx.globalAlpha = opacity; ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(96,165,250,.5)'; ctx.fillStyle = '#60a5fa'; ctx.font = '11px monospace';
    for (const line of lines) {
      for (const [offset, label] of [[asc, 'ascender'], [xh, 'x-height'], [0, 'baseline']] as const) {
        const y = line.base - offset;
        ctx.setLineDash(offset ? [4, 4] : []);
        rule(24, y, 24 + (width - 48) * progress, y);
        if (progress > 0.6) ctx.fillText(label, 28, y - 6);
      }
      ctx.setLineDash([]);
      line.bounds.forEach((x, i) => {
        const k = clamp(progress * 1.6 - i / line.bounds.length * 0.6);
        rule(x, line.base - asc - 28, x, lerp(line.base - asc - 28, line.base + 28, k));
        if (k > 0.5 && i < line.word.length) ctx.fillText(line.word[i], x, line.base + 50);
      });
      const left = line.x - 20, right = line.x + line.width + 20;
      for (const x of [left, right]) for (const y of [line.base - accent - 30, line.base + 30]) {
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.stroke();
        rule(x - 11, y, x + 11, y); rule(x, y - 11, x, y + 11);
      }
      const i = line.word.indexOf('à');
      if (i >= 0 && progress > 0.72) {
        const x = (line.bounds[i] + line.bounds[i + 1]) / 2;
        const y = line.base - (xh + accent) / 2, r = Math.max(12, (accent - xh) / 2 + 8);
        ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        const endX = Math.min(width - 100, x + r + 34);
        rule(x + r * 0.72, y - r * 0.72, endX, y - r - 34);
        rule(endX, y - r - 34, endX + 84, y - r - 34);
        ctx.fillText('dấu huyền', endX + 4, y - r - 40);
      }
      if (progress > 0.5) {
        const y = line.base - accent - 60;
        rule(line.x, y, line.x + line.width, y);
        ctx.fillText(`${Math.round(line.width)} px · Geist 700 · ${Math.round(fs)} px`, line.x, y - 10);
      }
    }
    ctx.restore();
  }

  function draw(t: number, sp: number) {
    if (!ctx) return;
    const auto = 0.6 * range(t, 1.8, 6.4);
    const guides = ease(range(auto, 0, 0.13));
    const guideOpacity = guides * (1 - range(auto, 0.46, 0.54));
    const scan = range(auto, 0.27, 0.43);
    const scanX = scan > 0 ? lerp(0, width, ease(scan)) : -10000;
    const settle = 1 - 0.2 * ease(range(auto, 0.46, 0.6));
    const cx = width / 2, cy = height * 0.46;
    const dotX = cx + (stop.x + stop.w / 2 - cx) * settle;
    const dotY = cy + (stop.y + stop.h / 2 - cy) * settle;
    const cover = Math.max(dotX, width - dotX, dotY, height - dotY) * 2 / (Math.min(stop.w, stop.h) * settle) + 2;
    const zoom = Math.pow(cover, ease(range(sp, 0, 0.2)));
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(dotX, dotY); ctx.scale(zoom, zoom); ctx.translate(-dotX, -dotY);
    ctx.translate(cx, cy); ctx.scale(settle, settle); ctx.translate(-cx, -cy);
    for (const dot of dots) {
      const arrival = ease(range(t, 0.15 + dot.delay * 0.9, 1.5 + dot.delay * 0.9));
      const gone = clamp((scanX - dot.x) / 36);
      if (gone === 1) continue;
      ctx.fillStyle = dot.blue ? '#60a5fa' : '#c7d2fe';
      ctx.shadowColor = '#60a5fa'; ctx.shadowBlur = dot.blue ? 8 : 0;
      ctx.beginPath();
      ctx.arc(lerp(dot.startX, dot.x, arrival), lerp(dot.startY, dot.y, arrival), step * 0.34 * (1 - gone), 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    if (guideOpacity > 0) blueprint(guides, guideOpacity);
    if (scan > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, scanX, height); ctx.clip();
      ctx.fillStyle = '#eef2ff'; ctx.font = font();
      lines.forEach((line) => ctx.fillText(line.word, line.x, line.base));
      ctx.restore();
    }
    ctx.fillStyle = '#2563eb';
    ctx.globalAlpha = scanX > stop.x || auto > 0.45 ? 1 : Math.floor(t * 2.2) % 2 ? 1 : 0.15;
    ctx.fillRect(stop.x, stop.y, stop.w, stop.h); ctx.globalAlpha = 1;
    if (scan > 0 && scan < 1) {
      const top = lines[0].base - accent - 46, bottom = lines[lines.length - 1].base + 46;
      const gradient = ctx.createLinearGradient(scanX - 90, 0, scanX, 0);
      gradient.addColorStop(0, 'rgba(96,165,250,0)'); gradient.addColorStop(1, 'rgba(96,165,250,.12)');
      ctx.fillStyle = gradient; ctx.fillRect(scanX - 90, top, 90, bottom - top);
      ctx.fillStyle = '#60a5fa'; ctx.fillRect(scanX - 1, top, 2, bottom - top); ctx.fillRect(scanX - 4, top - 4, 8, 8);
      ctx.font = '11px monospace'; ctx.fillText(`ink ${Math.round(scan * 100)}%`, scanX + 8, top + 4);
    }
    ctx.restore();
  }
  resize();
  return { draw, resize };
}
