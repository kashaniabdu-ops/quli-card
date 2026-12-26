// Draws the Quli / Mazdoor card (front & back) on canvases at 300 DPI.
// All positions are in millimetres; card size is CR80 = 85.6 x 54 mm.
const CARD_W = 85.6, CARD_H = 54, DPI = 300, K = DPI / 25.4;   // px per mm
const GREEN = "#01411c", GREEN2 = "#0a6b35", GOLD = "#ffe27a";
const UR = '"Nastaliq"', EN = 'Arial, Roboto, "Helvetica Neue", sans-serif';

function newCanvas() {
  const c = document.createElement("canvas");
  c.width = Math.round(CARD_W * K); c.height = Math.round(CARD_H * K);
  return c;
}

function makeDraw(ctx) {
  const P = v => v * K;
  return {
    rect(x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(P(x), P(y), P(w), P(h)); },
    text(str, x, y, { size, font = EN, bold = false, color = "#111", align = "left", rtl = false, maxW = 0, base = "alphabetic" }) {
      ctx.save();
      ctx.direction = rtl ? "rtl" : "ltr";
      ctx.textAlign = align; ctx.textBaseline = base; ctx.fillStyle = color;
      let s = size;
      ctx.font = `${bold ? "bold " : ""}${P(s)}px ${font}`;
      if (maxW) while (ctx.measureText(str).width > P(maxW) && s > size * 0.55) {   // shrink long text to fit
        s -= size * 0.04; ctx.font = `${bold ? "bold " : ""}${P(s)}px ${font}`;
      }
      ctx.fillText(str, P(x), P(y));
      ctx.restore();
    },
    width(str, size, font, bold) { ctx.font = `${bold ? "bold " : ""}${P(size)}px ${font}`; return ctx.measureText(str).width / K; },
    image(img, x, y, w, h, { cover = true } = {}) {
      if (!img) return;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (cover) {
        const r = w / h;
        if (sw / sh > r) { sw = sh * r; sx = (img.width - sw) / 2; } else { sh = sw / r; sy = (img.height - sh) / 2; }
        ctx.drawImage(img, sx, sy, sw, sh, P(x), P(y), P(w), P(h));
      } else {                       // contain
        const s = Math.min(w / img.width, h / img.height), dw = img.width * s, dh = img.height * s;
        ctx.drawImage(img, P(x + (w - dw) / 2), P(y + (h - dh) / 2), P(dw), P(dh));
      }
    },
    strokeRect(x, y, w, h, color, lw) { ctx.strokeStyle = color; ctx.lineWidth = P(lw); ctx.strokeRect(P(x), P(y), P(w), P(h)); },
    line(x1, y1, x2, y2, color, lw, dash) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = P(lw);
      if (dash) ctx.setLineDash(dash.map(P));
      ctx.beginPath(); ctx.moveTo(P(x1), P(y1)); ctx.lineTo(P(x2), P(y2)); ctx.stroke(); ctx.restore();
    },
    P, ctx,
  };
}

function drawFlag(d, x, y, w, h) {
  const { ctx, P } = d;
  d.rect(x - 0.2, y - 0.2, w + 0.4, h + 0.4, "rgba(255,255,255,.8)");
  d.rect(x, y, w, h, GREEN);
  d.rect(x, y, w / 4, h, "#fff");
  const cx = x + w * 0.613, cy = y + h * 0.52, r = h * 0.29;
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(P(cx), P(cy), P(r), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(P(cx + h * 0.075), P(cy - h * 0.07), P(r * 0.9), 0, Math.PI * 2); ctx.fill();
  // star
  const sx = x + w * 0.693, sy = y + h * 0.4, R = h * 0.1, r2 = R * 0.4, rot = -35 * Math.PI / 180;
  ctx.fillStyle = "#fff"; ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r2 : R;
    ctx[i ? "lineTo" : "moveTo"](P(sx + Math.cos(a) * rr), P(sy + Math.sin(a) * rr));
  }
  ctx.closePath(); ctx.fill();
}

function drawHeader(d, h) {
  const g = d.ctx.createLinearGradient(0, 0, d.P(CARD_W), 0);
  g.addColorStop(0, GREEN); g.addColorStop(1, GREEN2);
  d.ctx.fillStyle = g; d.ctx.fillRect(0, 0, d.P(CARD_W), d.P(h));
}

function drawWatermark(d, top, bottom) {
  const { ctx, P } = d;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, P(top), P(CARD_W), P(bottom - top)); ctx.clip();

  // 1. large faded Pakistan flag in the centre of the white area
  // (drawn fully on its own canvas first, then faded, so the crescent and star keep their shape)
  const fh = (bottom - top) * 0.82, fw = fh * 1.5;
  const fc = document.createElement("canvas"); fc.width = Math.round(P(fw)); fc.height = Math.round(P(fh));
  drawFlag(makeDraw(fc.getContext("2d")), 0.2, 0.2, fw - 0.4, fh - 0.4);
  ctx.globalAlpha = 0.13;
  ctx.drawImage(fc, P((CARD_W - fw) / 2), P((top + bottom) / 2 - fh / 2));

  // 2. repeated "PAKISTAN  TAFTAN" text, diagonal, all over
  ctx.globalAlpha = 0.085;
  ctx.fillStyle = GREEN2; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.font = `bold ${P(2.4)}px ${EN}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${P(0.35)}px`;
  ctx.translate(P(CARD_W / 2), P((top + bottom) / 2)); ctx.rotate(-20 * Math.PI / 180);
  const words = ["PAKISTAN", "TAFTAN"], gap = 4;
  for (let row = -12, r = 0; row <= 12; row++, r++) {
    let x = -75 + (row % 2 ? 8 : 0), i = r % 2;
    while (x < 75) {
      const w = words[i++ % 2];
      ctx.fillText(w, P(x), P(row * 5));
      x += ctx.measureText(w).width / K + gap;
    }
  }
  ctx.restore();
}

function drawStrip(d) {
  const y = CARD_H - 3.5;
  d.rect(0, y, CARD_W, 3.5, GREEN);
  const n = 8, step = CARD_W / n;
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    if (i % 2 === 0) d.text("PAKISTAN", x, y + 2.35, { size: 1.75, bold: true, color: "#fff", align: "center" });
    else d.text("پاکستان", x, y + 2.25, { size: 1.9, font: UR, color: "#fff", align: "center", rtl: true });
  }
}

function drawQR(d, text, x, y, size) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
  const q = qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(), quiet = 1.5, m = size / (n + quiet * 2);
  d.rect(x, y, size, size, "#fff");
  const { ctx, P } = d; ctx.fillStyle = "#000";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) {
    // round to whole device pixels so modules stay crisp
    const x0 = Math.round(P(x + (c + quiet) * m)), y0 = Math.round(P(y + (r + quiet) * m));
    const x1 = Math.round(P(x + (c + quiet + 1) * m)), y1 = Math.round(P(y + (r + quiet + 1) * m));
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
}

// data: { sno, name, father, cnic, photo(Image), qr(string) }
// s: settings with Urdu texts and images (logo, sign)
function drawFront(canvas, data, s) {
  const ctx = canvas.getContext("2d"), d = makeDraw(ctx);
  d.rect(0, 0, CARD_W, CARD_H, "#fff");

  // header
  drawHeader(d, 14);
  drawFlag(d, 2.5, 3, 12, 8);
  if (s.logoImg) {
    ctx.save(); ctx.fillStyle = "#fff"; ctx.beginPath();
    ctx.arc(d.P(CARD_W - 7.5), d.P(7), d.P(5), 0, Math.PI * 2); ctx.fill(); ctx.clip();
    d.image(s.logoImg, CARD_W - 12, 2.5, 9, 9, { cover: false }); ctx.restore();
  }
  const cx = CARD_W / 2 + 0.5;
  d.text(s.u_t1, cx, 3.1, { size: 1.9, font: UR, color: "#fff", align: "center", rtl: true, maxW: 52 });
  d.text(s.u_t2, cx, 8.3, { size: 2.85, font: UR, bold: true, color: "#fff", align: "center", rtl: true, maxW: 52 });
  d.text(s.u_t3, cx, 12.4, { size: 2.5, font: UR, bold: true, color: GOLD, align: "center", rtl: true, maxW: 54 });

  drawWatermark(d, 14, CARD_H - 3.5);

  // photo
  if (data.photo) d.image(data.photo, 3, 15.4, 19, 23);
  else { d.rect(3, 15.4, 19, 23, "#f2f4f2"); d.text("PHOTO", 12.5, 27.4, { size: 2, color: "#98a2b3", align: "center" }); }
  d.strokeRect(3, 15.4, 19, 23, GREEN, 0.4);

  // fields
  const right = CARD_W - 3, left = 24.5, labW = 19;
  const rows = [
    [s.u_sno, data.sno, "#b42318", 3.0],
    [s.u_name, data.name, "#111", 2.75],
    [s.u_father, data.father, "#111", 2.75],
    [s.u_cnic, data.cnic, "#111", 2.75],
  ];
  rows.forEach(([lab, val, color, size], i) => {
    const top = 15.4 + i * 4.7, mid = top + 2.35;
    d.text(lab, right, mid + 0.9, { size: 2.3, font: UR, bold: true, color: GREEN, align: "right", rtl: true, maxW: labW - 0.5 });
    d.text(String(val || "").toUpperCase(), left, mid + 1, { size, bold: true, color, maxW: right - labW - left - 0.5 });
    d.line(left, top + 4.7, right, top + 4.7, "#8a9a96", 0.2, [0.4, 0.4]);
  });

  // QR
  // QR code: 15 mm square, bottom-right (QR_MM = size)
  const QR_MM = 16;
  drawQR(d, data.qr, CARD_W - 2.8 - QR_MM, CARD_H - 3.6 - QR_MM, QR_MM);

  // signature
  const sx = 3, sw = 40, lineY = 46.6;
  if (s.signImg) d.image(s.signImg, sx + 5, 39.8, sw - 10, 6.5, { cover: false });
  d.line(sx + 4, lineY, sx + sw - 4, lineY, "#111", 0.3);
  d.text(s.u_sign, sx + sw / 2, lineY + 2.6, { size: 1.95, font: UR, bold: true, align: "center", rtl: true, maxW: sw });

  drawStrip(d);
}

function wrapRtl(d, text, size, maxW) {
  const out = [];
  for (const para of String(text).split(/\n/)) {
    const words = para.trim().split(/\s+/);
    let line = "";
    for (const w of words) {
      const t = line ? line + " " + w : w;
      if (line && d.width(t, size, UR) > maxW) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}

function drawBack(canvas, s) {
  const ctx = canvas.getContext("2d"), d = makeDraw(ctx);
  d.rect(0, 0, CARD_W, CARD_H, "#fff");
  drawHeader(d, 9);
  drawFlag(d, 2.5, 1.5, 9, 6);
  drawFlag(d, CARD_W - 11.5, 1.5, 9, 6);
  d.text(s.u_back, CARD_W / 2, 5.6, { size: 3.0, font: UR, bold: true, color: "#fff", align: "center", rtl: true, maxW: 58 });
  drawWatermark(d, 9, CARD_H - 3.5);

  // rules
  const size = 2.15, lh = 4.15, right = CARD_W - 4;
  wrapRtl(d, s.u_rules, size, CARD_W - 8).slice(0, 6)
    .forEach((ln, i) => d.text(ln, right, 13.4 + i * lh, { size, font: UR, color: "#222", align: "right", rtl: true }));

  // office + phone (right)
  d.text(s.u_office, right, 44.8, { size: 2.25, font: UR, bold: true, color: GREEN, align: "right", rtl: true, maxW: s.showThumb ? 58 : 77 });
  if (s.phone) d.text("Ph: " + s.phone, right, 48.6, { size: 2.1, bold: true, align: "right" });

  // thumb impression (left)
  if (s.showThumb) {
    ctx.save(); ctx.strokeStyle = "#555"; ctx.lineWidth = d.P(0.3);
    ctx.beginPath(); ctx.roundRect(d.P(4), d.P(36.2), d.P(15), d.P(10), d.P(1)); ctx.stroke(); ctx.restore();
    d.text(s.u_thumb, 11.5, 48.9, { size: 1.8, font: UR, align: "center", rtl: true });
  }
  drawStrip(d);
}
