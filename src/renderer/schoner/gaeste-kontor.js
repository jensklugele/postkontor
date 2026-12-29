/* Erzeugt aus src/teile mit tools/teile-bauen.mjs. Bitte dort ändern. */
(() => {
  // src/teile/schoner-tiere.js
  var z = (a, b) => a + Math.random() * (b - a);
  var weich = (w) => {
    w = Math.max(0, Math.min(1, w));
    return w * w * (3 - 2 * w);
  };
  var atem = (w, an = 0.12, aus = 0.16) => w <= 0 || w >= 1 ? 0 : Math.min(weich(w / an), weich((1 - w) / aus));
  var strich = (g, f, b) => {
    g.strokeStyle = f;
    g.lineWidth = b;
  };
  var schein = (g, x, y, r, ton, h, hell = 72) => {
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, `hsla(${ton},95%,${hell}%,${h})`);
    s.addColorStop(1, `hsla(${ton},95%,${hell}%,0)`);
    g.fillStyle = s;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  var ei = (g, x, y, a, b, w = 0) => {
    g.beginPath();
    g.ellipse(x, y, Math.max(0, a), Math.max(0, b), w, 0, 7);
  };
  var LEBEN2 = { biene: 9, kaefer: 10, ameisen: 11, spinne: 11, qualle: 13, wal: 15, schiff: 15, guck: 7, komet: 3.2, konfetti: 5.5 };
  var ANLEGEN = {
    biene(o) {
      o.s = Math.random() < 0.5 ? 1 : -1;
      o.p = z(0, 6);
    },
    kaefer(o) {
      o.s = Math.random() < 0.5 ? 1 : -1;
      o.ton = [4, 268, 44][Math.floor(z(0, 3))];
    },
    ameisen(o) {
      o.s = Math.random() < 0.5 ? 1 : -1;
      o.last = Math.floor(z(1, 6));
    },
    spinne(o) {
      o.lang = z(55, 105);
      o.p = z(0, 6);
    },
    qualle(o) {
      o.ton = [268, 190, 318][Math.floor(z(0, 3))];
      o.g = z(0.8, 1.25);
      o.p = z(0, 6);
    },
    wal(o) {
      o.s = o.x < 700 ? 1 : -1;
      o.sterne = Array.from({ length: 22 }, () => ({ x: z(-46, 40), y: z(-13, 11), r: z(0.5, 1.3), p: z(0, 6) }));
    },
    schiff(o) {
      o.s = o.x < 700 ? 1 : -1;
      o.funken = Array.from({ length: 16 }, () => ({ x: z(-1, 1), p: z(0, 1), v: z(0.16, 0.34) }));
    },
    guck(o) {
      o.ton = [140, 268, 190][Math.floor(z(0, 3))];
      o.augen = [-13, 0, 13].map((x) => ({ x, h: z(15, 27), p: z(0, 6) }));
    },
    komet(o) {
      const w = z(0.25, 0.7) * (Math.random() < 0.5 ? 1 : -1);
      o.vx = Math.cos(w) * (Math.random() < 0.5 ? 1 : -1) * 520;
      o.vy = Math.abs(Math.sin(w)) * 420;
    },
    konfetti(o) {
      o.teile = Array.from({ length: 54 }, () => ({ w: z(-2.9, -0.25), v: z(60, 190), t: [44, 268, 322, 196, 152][Math.floor(z(0, 5))], d: z(2, 8), p: z(0, 6), l: z(2.4, 5), f: z(0.7, 1.2) }));
    }
  };
  var MALEN2 = {
    biene(g, o, w, t) {
      const h = atem(w), ort = (q) => [o.x + o.s * (q * 210 - 20 + Math.sin(q * 15 + o.p) * 26), o.y - 24 + Math.sin(q * 22 + o.p) * 22 - q * 40];
      g.fillStyle = `rgba(255,222,140,${(0.35 * h).toFixed(3)})`;
      for (let i = 1; i < 15; i++) {
        const [x2, y2] = ort(Math.max(0, w - i * 0.011));
        g.beginPath();
        g.arc(x2, y2, 0.7, 0, 7);
        g.fill();
      }
      const [x, y] = ort(w), [vx] = ort(w - 4e-3), r = x >= vx ? 1 : -1;
      o.ex = x;
      o.ey = y;
      g.save();
      g.translate(x, y);
      g.scale(r, 1);
      g.rotate(-0.15);
      const f = Math.sin(t * 60) * 0.35;
      for (const s of [-0.5, 0.25]) {
        ei(g, s * 5, -6, 2.6, 5.6, s + f);
        g.fillStyle = `rgba(210,235,255,${(0.16 * h).toFixed(3)})`;
        g.fill();
        strich(g, `rgba(220,240,255,${(0.6 * h).toFixed(3)})`, 0.6);
        g.stroke();
      }
      ei(g, 0, 0, 7, 4.3);
      g.fillStyle = `rgba(255,196,60,${(0.38 * h).toFixed(3)})`;
      g.fill();
      strich(g, `rgba(255,214,110,${(0.95 * h).toFixed(3)})`, 0.8);
      g.stroke();
      for (const s of [-3.4, -0.4, 2.6]) {
        g.beginPath();
        g.moveTo(s, -3.7);
        g.quadraticCurveTo(s + 1.2, 0, s, 3.7);
        g.stroke();
      }
      ei(g, 7.6, -0.4, 2.3, 2.2);
      g.stroke();
      g.beginPath();
      g.moveTo(8.6, -2.2);
      g.quadraticCurveTo(10.5, -4.6, 12, -4.6);
      g.stroke();
      g.restore();
    },
    kaefer(g, o, w, t) {
      const h = atem(w), lauf = Math.min(w, 0.72) / 0.72, ab = weich((w - 0.74) / 0.26), x = o.x + o.s * ((lauf - 0.5) * o.breit * 1.2 + Math.sin(lauf * 19) * 3 + ab * 90), y = o.y + 9 - ab * 110;
      o.ex = x;
      o.ey = y;
      g.save();
      g.translate(x, y);
      g.scale(o.s, 1);
      g.rotate(-ab * 0.5);
      strich(g, `hsla(${o.ton},60%,82%,${(0.7 * h).toFixed(3)})`, 0.7);
      if (!ab) for (let i = 0; i < 3; i++) {
        const b = Math.sin(t * 13 + i * 2) * 1.8;
        g.beginPath();
        g.moveTo(-3 + i * 3, 0);
        g.lineTo(-4 + i * 3.4 + b, 4);
        g.stroke();
      }
      else for (const s of [-1, 1]) {
        ei(g, -4, -6 + s, 8, 2.4, -0.5 + Math.sin(t * 50) * 0.4 * s);
        g.stroke();
      }
      g.beginPath();
      g.arc(0, 0, 6, Math.PI, 0);
      g.closePath();
      g.fillStyle = `hsla(${o.ton},90%,62%,${(0.42 * h).toFixed(3)})`;
      g.fill();
      strich(g, `hsla(${o.ton},95%,76%,${(0.95 * h).toFixed(3)})`, 0.8);
      g.stroke();
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(0, 0);
      g.stroke();
      g.fillStyle = `rgba(255,245,235,${(0.85 * h).toFixed(3)})`;
      for (const [a, b] of [[-3, -2.4], [2.8, -2.4], [-1.6, -4.2], [1.7, -4.2]]) {
        g.beginPath();
        g.arc(a, b, 0.75, 0, 7);
        g.fill();
      }
      g.beginPath();
      g.arc(6.6, -1.4, 2, 0, 7);
      g.stroke();
      g.beginPath();
      g.moveTo(7.6, -3);
      g.lineTo(9.6, -5.2);
      g.moveTo(8, -2.6);
      g.lineTo(10.6, -3.8);
      g.stroke();
      g.restore();
    },
    ameisen(g, o, w, t) {
      const h = atem(w, 0.08, 0.1);
      for (let i = 0; i < 8; i++) {
        const q = w * 1.35 - i * 0.05;
        if (q < 0 || q > 1) continue;
        const l = h * Math.min(1, q * 8, (1 - q) * 8), x = o.x + o.s * (q - 0.5) * (o.breit + 90), y = o.y + 11 + Math.sin(q * 16) * 1.6;
        g.save();
        g.translate(x, y);
        g.scale(o.s, 1);
        g.fillStyle = `rgba(255,186,140,${(0.85 * l).toFixed(3)})`;
        for (const [a, r] of [[-2.7, 1.5], [0, 0.9], [2.3, 1.1]]) {
          ei(g, a, 0, r * 1.15, r);
          g.fill();
        }
        strich(g, `rgba(255,200,165,${(0.6 * l).toFixed(3)})`, 0.45);
        g.beginPath();
        for (let k = -1; k < 2; k++) {
          const b = Math.sin(t * 16 + k * 2 + i) * 1.2;
          g.moveTo(k * 1.1, 0);
          g.lineTo(k * 1.8 + b, 2.8);
          g.moveTo(k * 1.1, 0);
          g.lineTo(k * 1.8 - b, -2.4);
        }
        g.moveTo(3, -0.4);
        g.lineTo(4.8, -1.8);
        g.stroke();
        if (i === o.last) {
          g.beginPath();
          g.moveTo(-3, -3);
          g.quadraticCurveTo(0, -10, 5, -7);
          g.quadraticCurveTo(4, -2.6, -3, -3);
          g.fillStyle = `rgba(120,220,140,${(0.4 * l).toFixed(3)})`;
          g.fill();
          strich(g, `rgba(160,240,170,${(0.8 * l).toFixed(3)})`, 0.6);
          g.stroke();
        }
        g.restore();
      }
    },
    spinne(g, o, w, t) {
      const h = atem(w, 0.06, 0.08), tief = o.lang * (w < 0.3 ? weich(w / 0.3) : w > 0.72 ? 1 - weich((w - 0.72) / 0.26) : 1 + Math.sin(t * 2) * 0.03), s = Math.sin(t * 1.1 + o.p) * 0.13, x = o.x + Math.sin(s) * tief, y = o.y + 6 + Math.cos(s) * tief;
      strich(g, `rgba(225,215,245,${(0.4 * h).toFixed(3)})`, 0.5);
      g.beginPath();
      g.moveTo(o.x, o.y + 6);
      g.lineTo(x, y);
      g.stroke();
      g.save();
      g.translate(x, y);
      g.rotate(-s);
      strich(g, `rgba(215,198,255,${(0.85 * h).toFixed(3)})`, 0.7);
      for (const v of [-1, 1]) for (let i = 0; i < 4; i++) {
        const b = Math.sin(t * 5 + i * 1.4 + v) * 1.4, a = -7 + i * 4.6;
        g.beginPath();
        g.moveTo(0, 3);
        g.quadraticCurveTo(v * 7, a - 3 + b, v * (10 - Math.abs(i - 1.5)), a + 4 + b);
        g.stroke();
      }
      ei(g, 0, 6, 3.7, 4.6);
      g.fillStyle = `rgba(150,110,240,${(0.4 * h).toFixed(3)})`;
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(0, 0, 2.3, 0, 7);
      g.stroke();
      g.fillStyle = `rgba(255,226,150,${h.toFixed(3)})`;
      for (const v of [-0.9, 0.9]) {
        g.beginPath();
        g.arc(v, -0.4, 0.55, 0, 7);
        g.fill();
      }
      g.restore();
    },
    qualle(g, o, w, t) {
      const h = atem(w, 0.16, 0.22), puls = Math.sin(t * 2.1 + o.p), x = o.x + Math.sin(w * 8 + o.p) * 34, y = o.y + 20 - w * 170, b = 17 + puls * 2.6, k = 15 - puls * 2.2;
      o.ex = x;
      o.ey = y;
      g.save();
      g.translate(x, y);
      g.scale(o.g, o.g);
      g.rotate(Math.sin(w * 8) * 0.18);
      schein(g, 0, -4, 38, o.ton, 0.15 * h);
      g.beginPath();
      g.moveTo(-b, 0);
      g.bezierCurveTo(-b, -k * 1.7, b, -k * 1.7, b, 0);
      for (let i = 0; i < 5; i++) {
        const a = b - i * b * 0.4;
        g.quadraticCurveTo(a - b * 0.2, 5, a - b * 0.4, 0);
      }
      g.fillStyle = `hsla(${o.ton},85%,66%,${(0.17 * h).toFixed(3)})`;
      g.fill();
      strich(g, `hsla(${o.ton},92%,82%,${(0.8 * h).toFixed(3)})`, 0.8);
      g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 7 - 0.5) * b * 1.6, l = 26 + i % 3 * 9;
        g.beginPath();
        g.moveTo(a, 2);
        for (let q = 1; q <= 8; q++) g.lineTo(a + Math.sin(t * 2.4 + q * 0.8 + i) * q * 0.75, 2 + l * q / 8 * (1 - puls * 0.08));
        strich(g, `hsla(${o.ton + i * 7},90%,78%,${(0.38 * h).toFixed(3)})`, 0.6);
        g.stroke();
      }
      g.fillStyle = `hsla(${o.ton + 40},95%,86%,${(0.8 * h).toFixed(3)})`;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.arc(Math.sin(i * 2.2) * 9, -6 + Math.cos(i * 3.1) * 4, 0.8 + 0.5 * Math.sin(t * 3 + i), 0, 7);
        g.fill();
      }
      g.restore();
    },
    wal(g, o, w, t) {
      const h = atem(w, 0.16, 0.2), x = o.x + o.s * (w - 0.5) * 420, y = o.y + Math.sin(w * 9) * 22, f = Math.sin(t * 1.5) * 7;
      o.ex = x;
      o.ey = y;
      g.save();
      g.translate(x, y);
      g.scale(o.s, 1);
      g.rotate(Math.cos(w * 9) * 0.1);
      schein(g, 0, 0, 72, 238, 0.1 * h, 64);
      g.beginPath();
      g.moveTo(54, 2);
      g.bezierCurveTo(50, -20, 12, -24, -18, -13);
      g.bezierCurveTo(-36, -7, -48, -3 + f * 0.4, -58, -3 + f);
      g.bezierCurveTo(-65, -13 + f, -74, -15 + f, -80, -11 + f);
      g.bezierCurveTo(-76, -4 + f, -70, 0 + f, -66, 1 + f);
      g.bezierCurveTo(-71, 4 + f, -74, 9 + f, -75, 14 + f);
      g.bezierCurveTo(-66, 13 + f, -59, 8 + f, -55, 3 + f);
      g.bezierCurveTo(-36, 6, -14, 18, 14, 18);
      g.bezierCurveTo(38, 18, 54, 12, 54, 2);
      g.closePath();
      g.fillStyle = `rgba(96,92,220,${(0.15 * h).toFixed(3)})`;
      g.fill();
      strich(g, `rgba(190,190,255,${(0.75 * h).toFixed(3)})`, 0.8);
      g.stroke();
      g.beginPath();
      g.moveTo(16, 12);
      g.bezierCurveTo(10, 24, -2, 29 + f * 0.6, -9, 28 + f * 0.6);
      g.bezierCurveTo(-6, 20, 0, 14, 5, 13);
      g.stroke();
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(52 - i, 6 + i * 2.6);
        g.quadraticCurveTo(34, 10 + i * 2.4, 20 - i * 4, 11 + i * 1.8);
        strich(g, `rgba(190,190,255,${(0.26 * h).toFixed(3)})`, 0.5);
        g.stroke();
      }
      g.fillStyle = `rgba(255,240,200,${h.toFixed(3)})`;
      g.beginPath();
      g.arc(37, -1, 1.2, 0, 7);
      g.fill();
      for (const s of o.sterne) {
        g.fillStyle = `rgba(230,232,255,${((0.35 + 0.65 * Math.sin(t * 2 + s.p) ** 2) * h * 0.85).toFixed(3)})`;
        g.beginPath();
        g.arc(s.x, s.y * (1 - Math.abs(s.x) / 90), s.r, 0, 7);
        g.fill();
      }
      for (let i = 0; i < 15; i++) {
        const p = (t * 0.4 + i * 0.067) % 1, v = Math.sin(i * 2.4);
        g.fillStyle = `rgba(200,225,255,${(0.8 * Math.sin(Math.PI * p) * h).toFixed(3)})`;
        g.beginPath();
        g.arc(26 + v * 17 * p, -20 - 46 * p + 40 * p * p, 0.85, 0, 7);
        g.fill();
      }
      g.restore();
    },
    /* Raumschiff: gleitet heran, bleibt schweben, tastet die Schrift mit einem Lichtkegel ab und zieht dann mit langem Schweif davon. Am Steuer sitzt der Dreiäugige. */
    schiff(g, o, w, t) {
      const h = atem(w, 0.1, 0.07), an = weich(w / 0.34), weg = Math.max(0, (w - 0.72) / 0.28) ** 2.4, ruht = weich((w - 0.3) / 0.08) * (1 - weich((w - 0.66) / 0.07)), x = o.x + o.s * ((an - 1) * 330 + weg * 900), y = o.y - 74 + Math.sin(t * 1.3) * 5 - weg * 130 - (1 - an) * 46, neig = -0.1 * (1 - an) - weg * 0.22 + Math.sin(t * 0.9) * 0.025, schub = 0.35 + 0.65 * Math.max(1 - an, Math.min(1, weg * 5));
      if (ruht > 0) {
        const l = 74, b = 34 + Math.sin(t * 1.1) * 5, s = g.createLinearGradient(0, y + 14, 0, y + 14 + l);
        s.addColorStop(0, `rgba(190,170,255,${(0.3 * ruht * h).toFixed(3)})`);
        s.addColorStop(1, "rgba(160,215,255,0)");
        g.fillStyle = s;
        g.beginPath();
        g.moveTo(x - 7, y + 14);
        g.lineTo(x + 7, y + 14);
        g.lineTo(x + b, y + 14 + l);
        g.lineTo(x - b, y + 14 + l);
        g.closePath();
        g.fill();
        for (const f of o.funken) {
          const q = (f.p + t * f.v) % 1;
          g.fillStyle = `rgba(225,215,255,${(0.85 * Math.sin(Math.PI * q) * ruht * h).toFixed(3)})`;
          g.beginPath();
          g.arc(x + f.x * (7 + (b - 9) * (1 - q)), y + 14 + l * (1 - q), 0.9, 0, 7);
          g.fill();
        }
      }
      g.save();
      g.translate(x, y);
      g.scale(o.s, 1);
      g.rotate(neig);
      schein(g, 0, 0, 62, 262, 0.1 * h, 66);
      for (let i = 0; i < 7; i++) {
        const l = (22 + 95 * schub * (1 + weg)) * (1 - Math.abs(i - 3) * 0.15) * (0.9 + 0.1 * Math.sin(t * 17 + i * 2)), v = (i - 3) * 1.7, s = g.createLinearGradient(-41, 0, -41 - l, 0);
        s.addColorStop(0, `rgba(255,226,170,${(0.75 * h).toFixed(3)})`);
        s.addColorStop(0.3, `rgba(180,140,255,${(0.5 * h).toFixed(3)})`);
        s.addColorStop(1, "rgba(120,170,255,0)");
        g.strokeStyle = s;
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(-41, 2 + v);
        g.quadraticCurveTo(-41 - l * 0.5, 2 + v * 1.7 + Math.sin(t * 9 + i) * 1.3, -41 - l, 2 + v * 0.6);
        g.stroke();
      }
      const rand = `rgba(205,192,255,${(0.85 * h).toFixed(3)})`, fein = `rgba(205,192,255,${(0.36 * h).toFixed(3)})`;
      g.beginPath();
      g.moveTo(-26, -7);
      g.bezierCurveTo(-38, -14, -46, -25, -57, -27);
      g.bezierCurveTo(-54, -16, -48, -7, -39, -2);
      g.moveTo(-26, 10);
      g.bezierCurveTo(-36, 16, -42, 24, -52, 27);
      g.bezierCurveTo(-51, 18, -46, 10, -39, 6);
      g.fillStyle = `rgba(150,105,245,${(0.2 * h).toFixed(3)})`;
      g.fill();
      strich(g, rand, 0.8);
      g.stroke();
      g.beginPath();
      g.moveTo(58, 3);
      g.bezierCurveTo(44, -9, 20, -13, -6, -12);
      g.bezierCurveTo(-24, -11, -38, -7, -42, -3);
      g.lineTo(-42, 7);
      g.bezierCurveTo(-36, 12, -18, 16, 4, 15);
      g.bezierCurveTo(28, 14, 47, 10, 58, 3);
      g.closePath();
      g.fillStyle = `rgba(92,70,190,${(0.24 * h).toFixed(3)})`;
      g.fill();
      strich(g, rand, 0.9);
      g.stroke();
      strich(g, fein, 0.6);
      g.beginPath();
      g.moveTo(-41, 2);
      g.bezierCurveTo(-10, 5, 28, 6, 57, 3);
      g.moveTo(-30, -9);
      g.quadraticCurveTo(-25, 2, -30, 13);
      g.moveTo(31, -8.5);
      g.quadraticCurveTo(37, 2, 32, 11.5);
      g.stroke();
      for (let i = 0; i < 5; i++) {
        const l = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.6 - i * 0.9));
        g.fillStyle = `rgba(255,220,150,${(0.9 * l * h).toFixed(3)})`;
        g.beginPath();
        g.arc(-20 + i * 10.5, 9.6 - Math.abs(i - 2) * 0.3, 1.15, 0, 7);
        g.fill();
      }
      g.save();
      g.translate(8, -11);
      strich(g, `rgba(150,240,190,${(0.85 * h).toFixed(3)})`, 0.7);
      g.beginPath();
      g.moveTo(-6, 0);
      g.bezierCurveTo(-6, -6, 6, -6, 6, 0);
      g.stroke();
      for (const a of [-4.2, 0, 4.2]) {
        const ax = a + Math.sin(t * 1.7 + a) * 0.7, ay = -8.6 - (a ? 0 : 1.6);
        g.beginPath();
        g.moveTo(a * 0.7, -4);
        g.lineTo(ax, ay + 1.6);
        g.stroke();
        g.beginPath();
        g.arc(ax, ay, 1.6, 0, 7);
        g.stroke();
        g.fillStyle = `rgba(255,240,200,${(0.95 * h).toFixed(3)})`;
        g.beginPath();
        g.arc(ax + 0.5, ay + (ruht > 0.5 ? 0.5 : 0), 0.6, 0, 7);
        g.fill();
      }
      g.restore();
      g.beginPath();
      g.moveTo(-9, -12);
      g.bezierCurveTo(-7, -29, 22, -30, 27, -10);
      g.fillStyle = `rgba(170,215,255,${(0.1 * h).toFixed(3)})`;
      g.fill();
      strich(g, `rgba(200,230,255,${(0.75 * h).toFixed(3)})`, 0.8);
      g.stroke();
      g.beginPath();
      g.moveTo(-3.5, -16);
      g.quadraticCurveTo(0, -23, 7, -24);
      strich(g, `rgba(255,255,255,${(0.6 * h).toFixed(3)})`, 0.8);
      g.stroke();
      g.save();
      g.translate(-19, 1);
      g.scale(o.s, 1);
      strich(g, `rgba(255,214,140,${(0.9 * h).toFixed(3)})`, 1);
      g.beginPath();
      g.moveTo(-2.6, -5.4);
      g.lineTo(-2.6, 3.4);
      g.moveTo(3, -5.4);
      g.lineTo(-2.2, -0.6);
      g.lineTo(3.2, 3.4);
      g.stroke();
      g.restore();
      g.restore();
    },
    guck(g, o, w, t) {
      const h = atem(w, 0.05, 0.06), auf = Math.min(weich(w / 0.16), weich((1 - w) / 0.16)), sx = Math.sin(t * 1.3) * 1.5;
      g.save();
      g.beginPath();
      g.rect(o.x - 60, o.y - 70, 120, 63);
      g.clip();
      g.translate(o.x, o.y - 7 + (1 - auf) * 40);
      strich(g, `hsla(${o.ton},75%,76%,${(0.85 * h).toFixed(3)})`, 0.9);
      g.beginPath();
      g.moveTo(-21, 2);
      g.bezierCurveTo(-22, -17, 22, -17, 21, 2);
      g.fillStyle = `hsla(${o.ton},70%,55%,${(0.2 * h).toFixed(3)})`;
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-5, -4);
      g.quadraticCurveTo(0, -0.5, 5, -4);
      g.stroke();
      for (const a of o.augen) {
        const x = a.x * 1.05 + Math.sin(t * 1.7 + a.p) * 2.4, y = -9 - a.h, zu = Math.sin(t * 0.9 + a.p) > 0.96 ? 0.12 : 1;
        g.beginPath();
        g.moveTo(a.x * 0.7, -11);
        g.quadraticCurveTo(a.x * 0.6, -16, x, y + 4.5);
        g.stroke();
        ei(g, x, y, 4.7, 4.7 * zu);
        g.fillStyle = `rgba(245,250,255,${(0.24 * h).toFixed(3)})`;
        g.fill();
        g.stroke();
        if (zu === 1) {
          g.fillStyle = `hsla(${o.ton + 180},90%,80%,${h.toFixed(3)})`;
          g.beginPath();
          g.arc(x + sx, y + 0.3, 1.7, 0, 7);
          g.fill();
        }
      }
      g.restore();
    },
    komet(g, o, w) {
      const h = atem(w, 0.1, 0.4), x = o.x + (w - 0.35) * o.vx, y = o.y + (w - 0.35) * o.vy, l = Math.hypot(o.vx, o.vy) || 1;
      for (let i = 0; i < 6; i++) {
        const v = (i - 2.5) * 1.5, n = 90 + i % 3 * 34, s = g.createLinearGradient(x, y, x - o.vx / l * n, y - o.vy / l * n);
        s.addColorStop(0, `rgba(210,232,255,${(0.6 * h).toFixed(3)})`);
        s.addColorStop(1, "rgba(150,130,255,0)");
        g.strokeStyle = s;
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - o.vx / l * n - o.vy / l * v * 3, y - o.vy / l * n + o.vx / l * v * 3);
        g.stroke();
      }
      schein(g, x, y, 11, 210, 0.7 * h, 84);
    },
    konfetti(g, o, w, t) {
      const h = 1 - weich((w - 0.62) / 0.38), s = w * o.dauer;
      for (const q of o.teile) {
        const b = (1 - Math.exp(-1.9 * s)) / 1.9, x = o.x + Math.cos(q.w) * q.v * b + Math.sin(t * 1.7 * q.f + q.p) * 7 * Math.min(1, s), y = o.y + Math.sin(q.w) * q.v * b + 15 * s * q.f + 5 * s * s * q.f;
        g.save();
        g.translate(x, y);
        g.rotate(q.p + t * 1.3 * q.f);
        g.scale(1, 0.2 + 0.8 * Math.abs(Math.sin(t * q.d * 0.55 + q.p)));
        g.fillStyle = `hsla(${q.t},88%,74%,${(0.72 * h).toFixed(3)})`;
        g.fillRect(-q.l / 2, -1, q.l, 2);
        g.restore();
      }
    }
  };

  // src/teile/schoner-kosmos.js
  var z2 = (a, b) => a + Math.random() * (b - a);
  var klemm = (w) => Math.max(0, Math.min(1, w));
  var weich2 = (w) => {
    w = klemm(w);
    return w * w * (3 - 2 * w);
  };
  var atem2 = (w, an = 0.12, aus = 0.16) => w <= 0 || w >= 1 ? 0 : Math.min(weich2(w / an), weich2((1 - w) / aus));
  var strich2 = (g, f, b) => {
    g.strokeStyle = f;
    g.lineWidth = b;
  };
  var zug = (g, P) => {
    g.beginPath();
    P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.stroke();
  };
  var schein2 = (g, x, y, r, ton, h, hell = 72) => {
    const s = g.createRadialGradient(x, y, 0, x, y, Math.max(0.1, r));
    s.addColorStop(0, `hsla(${ton},95%,${hell}%,${h})`);
    s.addColorStop(1, `hsla(${ton},95%,${hell}%,0)`);
    g.fillStyle = s;
    g.beginPath();
    g.arc(x, y, Math.max(0.1, r), 0, 7);
    g.fill();
  };
  var LEBEN3 = { sonde: 16, formel: 9, paar: 24, urknall: 17 };
  var PAAR = { weg: 3.6, danach: 4.2 };
  var FORMELN = ["E = mc²", "Δx · Δp ≥ ℏ/2", "iℏ ∂ψ/∂t = Ĥψ", "G_μ_ν + Λg_μ_ν = (8πG/c⁴) T_μ_ν", "S = k · ln W", "r_s = 2GM/c²", "v = H₀ · d", "T = ℏc³/(8πGMk)", "|Ψ⟩ = (|↑↓⟩ − |↓↑⟩)/√2", "e^i^π + 1 = 0", "F = G · m₁m₂/r²", "E = h · f", "λ = h/p", "ΔS ≥ 0", "pV = nRT"];
  var zerlegen = (f) => {
    const Z = [];
    let lage = 0;
    for (const c of f) {
      if (c === "_") lage = 1;
      else if (c === "^") lage = -1;
      else {
        Z.push([c, lage]);
        lage = 0;
      }
    }
    return Z;
  };
  var raum = (w) => w <= 0 ? 0 : 1 - Math.exp(-9 * w) * 0.55 - 0.45 * (1 - w) ** 1.6 + 0.38 * w ** 3;
  var beutel = [];
  var ANLEGEN3 = {
    sonde(o) {
      o.s = o.x < 700 ? 1 : -1;
      o.p = z2(0, 6);
    },
    formel(o) {
      if (!beutel.length) beutel = [...FORMELN].sort(() => Math.random() - 0.5);
      o.text = beutel.pop();
      o.glyphen = zerlegen(o.text);
      o.ton = [268, 44, 196, 318][Math.floor(z2(0, 4))];
      o.vx = z2(-9, 9);
      o.d = z2(-0.12, 0.12);
      o.g = z2(16, 25);
    },
    paar(o) {
      o.a = [o.x - 120, o.y - 34];
      o.b = [o.x + 120, o.y + 34];
      o.oben = Math.random() < 0.5;
      o.p = z2(0, 6);
    },
    urknall(o) {
      o.R = 420;
      o.teile = Array.from({ length: 460 }, () => {
        const w = z2(0, 6.283), arm = Math.round(w / 0.5236) * 0.5236;
        return { w: w + (arm - w) * z2(0.1, 0.8), r: Math.sqrt(z2(4e-3, 1)), p: z2(0, 6), g: z2(0.5, 1.5) };
      });
      o.gal = Array.from({ length: 15 }, (_, i) => ({ w: i * 2.4 + z2(-0.2, 0.2), r: 0.2 + 0.78 * Math.sqrt((i + 0.5) / 15), g: z2(8, 19), n: z2(0.3, 0.85), d: z2(0, 6), s: Math.random() < 0.5 ? 1 : -1 }));
    }
  };
  var pfeil = (g, l) => {
    g.beginPath();
    g.moveTo(0, l);
    g.lineTo(0, -l);
    g.moveTo(-3.2, -l + 4);
    g.lineTo(0, -l);
    g.lineTo(3.2, -l + 4);
    g.stroke();
  };
  var MALEN3 = {
    /* Sonde mit großer Schüssel, langen Auslegern und goldener Schallplatte, sie funkt nach Hause zu einem winzigen blauen Punkt */
    sonde(g, o, w, t) {
      const h = atem2(w, 0.1, 0.14), x = o.x + o.s * (w - 0.5) * 340, y = o.y - 34 - w * 46, r = `rgba(214,208,245,${(0.82 * h).toFixed(3)})`, f = `rgba(214,208,245,${(0.38 * h).toFixed(3)})`;
      o.ex = x;
      o.ey = y;
      g.save();
      g.translate(x, y);
      g.scale(o.s, 1);
      g.rotate(-0.16 + Math.sin(t * 0.35 + o.p) * 0.12);
      schein2(g, 0, 0, 56, 250, 0.08 * h);
      strich2(g, f, 0.6);
      zug(g, [[8, 3], [92, 24]]);
      zug(g, [[8, 7], [92, 27]]);
      g.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = 8 + i * 6, b = a + 6;
        g.moveTo(a, 3 + (a - 8) * 0.25);
        g.lineTo(b, 7 + (b - 8) * 0.238);
        g.lineTo(b, 3 + (b - 8) * 0.25);
      }
      g.stroke();
      zug(g, [[4, 8], [58, 62]]);
      zug(g, [[2, 9], [-24, 66]]);
      strich2(g, r, 0.8);
      zug(g, [[-6, 6], [-37, 25]]);
      for (let i = 0; i < 3; i++) {
        g.save();
        g.translate(-23 - i * 8.6, 16.4 + i * 5.3);
        g.rotate(-0.55);
        g.beginPath();
        g.rect(-3.6, -3, 7.2, 6);
        g.stroke();
        g.restore();
      }
      zug(g, [[7, -2], [34, -17]]);
      g.beginPath();
      g.rect(33, -23, 9, 7);
      g.stroke();
      g.beginPath();
      g.arc(30, -14, 2.4, 0, 7);
      g.stroke();
      schein2(g, 38, -20, 4, 196, 0.5 * h * (0.6 + 0.4 * Math.sin(t * 2)));
      g.beginPath();
      g.moveTo(-12, -2);
      g.lineTo(-8, 8);
      g.lineTo(8, 9);
      g.lineTo(12, 0);
      g.lineTo(8, -5);
      g.lineTo(-8, -5);
      g.closePath();
      g.fillStyle = `rgba(120,92,215,${(0.26 * h).toFixed(3)})`;
      g.fill();
      g.stroke();
      strich2(g, f, 0.5);
      zug(g, [[-4, -5], [-3.4, 8.4]]);
      zug(g, [[4, -5], [3.4, 8.8]]);
      const gold = 0.6 + 0.4 * Math.sin(t * 1.1 + o.p);
      g.beginPath();
      g.arc(0, 2.4, 3.5, 0, 7);
      g.fillStyle = `rgba(255,205,100,${(0.4 * gold * h).toFixed(3)})`;
      g.fill();
      strich2(g, `rgba(255,222,150,${(0.95 * h).toFixed(3)})`, 0.7);
      g.stroke();
      g.beginPath();
      g.arc(0, 2.4, 1.6, 0, 7);
      g.stroke();
      schein2(g, 0, 2.4, 9, 44, 0.3 * gold * h);
      g.save();
      g.translate(-2, -13);
      g.rotate(-0.12);
      strich2(g, r, 0.9);
      g.beginPath();
      g.ellipse(0, 0, 25, 8.5, 0, 0, 7);
      g.fillStyle = `rgba(190,180,255,${(0.14 * h).toFixed(3)})`;
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-25, 0);
      g.bezierCurveTo(-17, 12, 17, 12, 25, 0);
      g.stroke();
      strich2(g, f, 0.5);
      for (const q of [0.68, 0.36]) {
        g.beginPath();
        g.ellipse(0, 0.6, 25 * q, 8.5 * q, 0, 0, 7);
        g.stroke();
      }
      strich2(g, r, 0.7);
      zug(g, [[-11, 2], [0, -14], [11, 2]]);
      zug(g, [[0, 7], [0, -14]]);
      g.beginPath();
      g.arc(0, -15, 1.8, 0, 7);
      g.stroke();
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.32 + i * 0.25) % 1;
        strich2(g, `rgba(170,215,255,${(0.55 * Math.sin(Math.PI * q) * h).toFixed(3)})`, 0.8);
        g.beginPath();
        g.arc(0, -15, 7 + q * 52, -Math.PI / 2 - 0.34, -Math.PI / 2 + 0.34);
        g.stroke();
      }
      schein2(g, 0, -92, 5, 206, 0.8 * h, 78);
      g.fillStyle = `rgba(190,225,255,${h.toFixed(3)})`;
      g.beginPath();
      g.arc(0, -92, 1, 0, 7);
      g.fill();
      g.restore();
      g.restore();
    },
    /* Formel: schreibt sich wie mit leuchtender Kreide und verweht */
    formel(g, o, w, t) {
      const h = atem2(w, 0.03, 0.3), Z = o.glyphen, n = Math.ceil(Z.length * klemm(w / 0.34)), s = w * o.dauer, v = weich2((w - 0.7) / 0.3);
      g.save();
      g.translate(o.x + o.vx * s, o.y - 24 - s * 7);
      g.rotate(o.d + Math.sin(t * 0.6) * 0.02);
      const satz = (l) => `italic 500 ${(o.g * (l ? 0.64 : 1)).toFixed(1)}px 'Cambria Math', 'STIX Two Math', Cambria, Georgia, 'DejaVu Serif', serif`;
      if (!o.weiten) {
        o.weiten = Z.map(([c, l]) => {
          g.font = satz(l);
          return g.measureText(c)?.width || 8;
        });
        o.lang = o.weiten.reduce((a, b) => a + b, 0);
      }
      const br = o.lang / 2;
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.shadowColor = `hsla(${o.ton},95%,70%,${(0.8 * h).toFixed(3)})`;
      g.shadowBlur = 9;
      g.fillStyle = `hsla(${o.ton},90%,86%,${(0.8 * h * (1 - v)).toFixed(3)})`;
      let gx = -br;
      for (let i = 0; i < n; i++) {
        const [c, l] = Z[i];
        g.font = satz(l);
        g.fillText(c, gx, l * o.g * 0.3);
        gx += o.weiten[i];
      }
      g.shadowBlur = 0;
      if (v > 0) for (let i = 0; i < 26; i++) {
        const a = -br + i / 26 * br * 2;
        g.fillStyle = `hsla(${o.ton},90%,84%,${(0.7 * h).toFixed(3)})`;
        g.fillRect(a + v * (18 + i * 7 % 23), Math.sin(i * 2.7) * 6 - v * (10 + i * 13 % 31), 1.2, 1.2);
      }
      g.restore();
    },
    /* Verschränkung: ein gemeinsamer Ursprung, zwei Teilchen, beide noch unentschieden. Erst wenn die Schlange eins berührt (o.mess), legen sich beide im selben Augenblick fest, immer entgegengesetzt. Zwischen beiden fliegt nichts hin und her, das Band schwingt nur auf der Stelle. Kommt sie nie vorbei, bleibt es offen. */
    paar(g, o, w, t) {
      const alter = w * o.dauer, h = Math.min(weich2(alter / 0.7), weich2((o.dauer - alter) / 1.5)), q = weich2(alter / PAAR.weg), fest = o.mess !== void 0, seit = fest ? t - o.mess : 0, M = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2], A = [M[0] + (o.a[0] - M[0]) * q, M[1] + (o.a[1] - M[1]) * q], B = [M[0] + (o.b[0] - M[0]) * q, M[1] + (o.b[1] - M[1]) * q], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l, rest = fest ? Math.max(0, 1 - seit / 0.5) : 1;
      if (rest) for (const v of [0, Math.PI]) {
        strich2(g, `hsla(${v ? 190 : 318},92%,78%,${(0.34 * h * rest).toFixed(3)})`, 0.8);
        g.beginPath();
        const N = Math.max(12, Math.round(l / 7));
        for (let i = 0; i <= N; i++) {
          const p = i / N, d = Math.sin(p * Math.PI * 2 * Math.max(2, Math.round(l / 85)) + v) * Math.cos(t * 1.5) * 10 * Math.sin(Math.PI * p) ** 0.5, x = A[0] + (B[0] - A[0]) * p + nx * d, y = A[1] + (B[1] - A[1]) * p + ny * d;
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
      [A, B].forEach(([x, y], i) => {
        const auf = i === 0 === o.oben, ton = fest ? auf ? 318 : 190 : 254 + Math.sin(t * 5 + o.p) * 64;
        schein2(g, x, y, 26, ton, 0.32 * h);
        g.save();
        g.translate(x, y);
        strich2(g, `hsla(${ton},92%,82%,${(0.85 * h).toFixed(3)})`, 0.8);
        g.beginPath();
        g.arc(0, 0, 8.5, 0, 7);
        g.stroke();
        g.save();
        g.rotate(0.4);
        g.beginPath();
        g.ellipse(0, 0, 15, 4.6, 0, 0, 7);
        strich2(g, `hsla(${ton},92%,82%,${(0.42 * h).toFixed(3)})`, 0.7);
        g.stroke();
        g.restore();
        if (fest) {
          strich2(g, `hsla(${ton},95%,90%,${h.toFixed(3)})`, 1.3);
          g.rotate(auf ? 0 : Math.PI);
          pfeil(g, 13);
        } else for (let k = 0; k < 7; k++) {
          g.save();
          g.rotate(t * 5.5 * (i ? -1 : 1) + k * 0.45);
          strich2(g, `hsla(${ton},92%,86%,${(0.32 * h * (1 - k / 8)).toFixed(3)})`, 0.9);
          pfeil(g, 12);
          g.restore();
        }
        g.restore();
        if (fest && seit < 1.6) {
          const k = seit / 1.6;
          strich2(g, `hsla(${ton},95%,84%,${(0.75 * (1 - k)).toFixed(3)})`, 1);
          g.beginPath();
          g.arc(x, y, 10 + 46 * weich2(k), 0, 7);
          g.stroke();
        }
      });
    },
    /* Singularität, Urknall, Expansion: alles schrumpft auf einen Punkt, dann entsteht der Raum und trägt die Galaxien auseinander, je weiter draußen, desto schneller und röter */
    urknall(g, o, w, t) {
      const vor = 0.17;
      if (w < vor) {
        const k = w / vor, e = 1 - weich2(k);
        for (let i = 0; i < 46; i++) {
          const a2 = i * 2.399, r = (30 + i * 37 % 210) * e, l = 5 + 32 * k * e;
          strich2(g, `hsla(${i % 3 ? 262 : 44},92%,80%,${(0.5 * Math.min(1, k * 4)).toFixed(3)})`, 0.7);
          zug(g, [[o.x + Math.cos(a2 + k * 1.6) * r, o.y + Math.sin(a2 + k * 1.6) * r], [o.x + Math.cos(a2 + k * 1.6 - 0.06) * (r + l), o.y + Math.sin(a2 + k * 1.6 - 0.06) * (r + l)]]);
        }
        schein2(g, o.x, o.y, 5 + 13 * k, 44, 0.85 * k, 88);
        g.fillStyle = `rgba(255,252,240,${k.toFixed(3)})`;
        g.beginPath();
        g.arc(o.x, o.y, 1.7 + Math.sin(t * 24) * 0.4, 0, 7);
        g.fill();
        return;
      }
      const s = (w - vor) / (1 - vor), a = raum(s), h = 1 - weich2((s - 0.74) / 0.26), R = o.R;
      if (s < 0.22) {
        const k = s / 0.22;
        schein2(g, o.x, o.y, R * (0.12 + k * 0.75), 40, 0.42 * (1 - k) ** 1.5, 84);
        for (let i = 0; i < 3; i++) {
          const q = klemm(k * 1.15 - i * 0.1);
          strich2(g, `hsla(${44 + i * 90},95%,84%,${(0.6 * (1 - q)).toFixed(3)})`, 1.2);
          g.beginPath();
          g.arc(o.x, o.y, R * q * 1.1, 0, 7);
          g.stroke();
        }
      }
      strich2(g, `rgba(150,130,235,${(0.2 * h * Math.min(1, s * 5)).toFixed(3)})`, 0.6);
      for (let i = 1; i <= 6; i++) {
        g.beginPath();
        g.arc(o.x, o.y, R * a * i / 6, 0, 7);
        g.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const c = Math.cos(i * 0.5236), d = Math.sin(i * 0.5236);
        zug(g, [[o.x + c * R * a * 0.06, o.y + d * R * a * 0.06], [o.x + c * R * a, o.y + d * R * a]]);
      }
      for (const p of o.teile) {
        const r = p.r * R * a, x = o.x + Math.cos(p.w + s * 0.1) * r, y = o.y + Math.sin(p.w + s * 0.1) * r, heiss = klemm(1 - s * 4.5), ton = heiss > 0 ? 44 : p.p > 4 ? 208 : 268, l = h * (0.45 + 0.5 * Math.sin(t * 1.6 + p.p) ** 2);
        g.fillStyle = `hsla(${ton},92%,${(76 + heiss * 14).toFixed(0)}%,${l.toFixed(3)})`;
        g.fillRect(x - p.g / 2, y - p.g / 2, p.g, p.g);
      }
      const da = weich2((s - 0.16) / 0.2);
      if (da > 0) for (const q of o.gal) {
        const r = q.r * R * a, x = o.x + Math.cos(q.w) * r, y = o.y + Math.sin(q.w) * r, rot = q.r * weich2((s - 0.3) / 0.6), ton = 215 - rot * 205;
        g.save();
        g.translate(x, y);
        g.rotate(q.d);
        g.scale(1, q.n);
        schein2(g, 0, 0, q.g * 0.75, ton < 60 ? 26 : ton, 0.5 * da * h, 80);
        strich2(g, `hsla(${ton < 60 ? 18 : ton},88%,80%,${(0.8 * da * h).toFixed(3)})`, 0.7);
        for (const v of [0, Math.PI]) {
          g.beginPath();
          for (let i = 0; i <= 18; i++) {
            const b = v + q.s * (i * 0.24 + t * 0.22), l = q.g * (0.12 + i / 18 * 0.95) * da;
            i ? g.lineTo(Math.cos(b) * l, Math.sin(b) * l) : g.moveTo(Math.cos(b) * l, Math.sin(b) * l);
          }
          g.stroke();
        }
        g.restore();
      }
    }
  };

  // src/teile/schoner-stoff.js
  var z3 = (a, b) => a + Math.random() * (b - a);
  var klemm2 = (w) => Math.max(0, Math.min(1, w));
  var weich3 = (w) => {
    w = klemm2(w);
    return w * w * (3 - 2 * w);
  };
  var atem3 = (w, an = 0.12, aus = 0.16) => w <= 0 || w >= 1 ? 0 : Math.min(weich3(w / an), weich3((1 - w) / aus));
  var schein3 = (g, x, y, r, ton, h, hell = 72) => {
    const s = g.createRadialGradient(x, y, 0, x, y, Math.max(0.1, r));
    s.addColorStop(0, `hsla(${ton},95%,${hell}%,${h})`);
    s.addColorStop(1, `hsla(${ton},95%,${hell}%,0)`);
    g.fillStyle = s;
    g.beginPath();
    g.arc(x, y, Math.max(0.1, r), 0, 7);
    g.fill();
  };
  var punkt = (g, x, y, r) => {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  var wort = (g, t, x, y, groesse, farbe) => {
    g.font = `500 ${groesse}px Inter, 'Segoe UI', system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = farbe;
    g.fillText(t, x, y);
  };
  var LEBEN4 = { atom: 12, kaelte: 15, hitze: 15, unendlich: 13 };
  var ELEMENTE = "H Wasserstoff,He Helium,Li Lithium,Be Beryllium,B Bor,C Kohlenstoff,N Stickstoff,O Sauerstoff,F Fluor,Ne Neon,Na Natrium,Mg Magnesium,Al Aluminium,Si Silicium,P Phosphor,S Schwefel,Cl Chlor,Ar Argon,K Kalium,Ca Calcium,Sc Scandium,Ti Titan,V Vanadium,Cr Chrom,Mn Mangan,Fe Eisen,Co Cobalt,Ni Nickel,Cu Kupfer,Zn Zink,Ga Gallium,Ge Germanium,As Arsen,Se Selen,Br Brom,Kr Krypton,Rb Rubidium,Sr Strontium,Y Yttrium,Zr Zirconium,Nb Niob,Mo Molybdän,Tc Technetium,Ru Ruthenium,Rh Rhodium,Pd Palladium,Ag Silber,Cd Cadmium,In Indium,Sn Zinn,Sb Antimon,Te Tellur,I Iod,Xe Xenon,Cs Caesium,Ba Barium,La Lanthan,Ce Cer,Pr Praseodym,Nd Neodym,Pm Promethium,Sm Samarium,Eu Europium,Gd Gadolinium,Tb Terbium,Dy Dysprosium,Ho Holmium,Er Erbium,Tm Thulium,Yb Ytterbium,Lu Lutetium,Hf Hafnium,Ta Tantal,W Wolfram,Re Rhenium,Os Osmium,Ir Iridium,Pt Platin,Au Gold,Hg Quecksilber,Tl Thallium,Pb Blei,Bi Bismut,Po Polonium,At Astat,Rn Radon,Fr Francium,Ra Radium,Ac Actinium,Th Thorium,Pa Protactinium,U Uran,Np Neptunium,Pu Plutonium,Am Americium,Cm Curium,Bk Berkelium,Cf Californium,Es Einsteinium,Fm Fermium,Md Mendelevium,No Nobelium,Lr Lawrencium,Rf Rutherfordium,Db Dubnium,Sg Seaborgium,Bh Bohrium,Hs Hassium,Mt Meitnerium,Ds Darmstadtium,Rg Roentgenium,Cn Copernicium,Nh Nihonium,Fl Flerovium,Mc Moscovium,Lv Livermorium,Ts Tenness,Og Oganesson".split(",").map((e) => e.split(" "));
  var FOLGE = [[1, 2], [2, 2], [2, 6], [3, 2], [3, 6], [4, 2], [3, 10], [4, 6], [5, 2], [4, 10], [5, 6], [6, 2], [4, 14], [5, 10], [6, 6], [7, 2], [5, 14], [6, 10], [7, 6]];
  var ANDERS = { 24: [4, 3, 1], 29: [4, 3, 1], 41: [5, 4, 1], 42: [5, 4, 1], 44: [5, 4, 1], 45: [5, 4, 1], 46: [5, 4, 2], 47: [5, 4, 1], 57: [4, 5, 1], 58: [4, 5, 1], 64: [4, 5, 1], 78: [6, 5, 1], 79: [6, 5, 1], 89: [5, 6, 1], 90: [5, 6, 2], 91: [5, 6, 1], 92: [5, 6, 1], 93: [5, 6, 1], 96: [5, 6, 1], 103: [6, 7, 1] };
  function schalen(nr) {
    const S = [0, 0, 0, 0, 0, 0, 0];
    let rest = nr;
    for (const [n, k] of FOLGE) {
      const e = Math.min(rest, k);
      S[n - 1] += e;
      rest -= e;
      if (!rest) break;
    }
    const a = ANDERS[nr];
    if (a) {
      S[a[0] - 1] -= a[2];
      S[a[1] - 1] += a[2];
    }
    while (!S[S.length - 1]) S.pop();
    return S;
  }
  var kelvin = (w) => 293 * 10 ** (-9 * weich3(w / 0.72));
  var kelvinText = (k) => k >= 1 ? k.toFixed(k >= 10 ? 0 : 1).replace(".", ",") + " K" : k >= 1e-3 ? (k * 1e3).toFixed(k >= 0.01 ? 0 : 1).replace(".", ",") + " mK" : k >= 1e-6 ? (k * 1e6).toFixed(0) + " µK" : (k * 1e9).toFixed(0) + " nK";
  var HITZE = [[0, "1.000 °C", "Glut"], [0.2, "5.500 °C", "Oberfläche der Sonne"], [0.38, "15 Millionen °C", "Kern der Sonne"], [0.54, "5 Billionen °C", "Urmaterie, im Labor erreicht"], [0.7, "1,4 · 10³² K", "Planck-Temperatur"]];
  var beutel2 = [];
  var ANLEGEN4 = {
    atom(o) {
      if (!beutel2.length) beutel2 = ELEMENTE.map((_, i) => i + 1).sort(() => Math.random() - 0.5);
      o.nr = beutel2.pop();
      [o.zeichen, o.name] = ELEMENTE[o.nr - 1];
      o.schalen = schalen(o.nr);
      o.ton = [196, 268, 44, 160, 318, 24, 222][o.schalen.length - 1];
      o.n = z3(-0.5, 0.5);
      o.kern = Array.from({ length: Math.min(26, 2 + Math.round(o.nr / 4)) }, (_, i) => [i * 2.4, Math.sqrt(i) * 1.15, i % 2]);
    },
    kaelte(o) {
      o.gitter = [];
      for (let r = -3; r <= 3; r++) for (let q = -3; q <= 3; q++) if (Math.abs(q + r) <= 3) o.gitter.push({ x: (q + r / 2) * 17, y: r * 14.7, p: z3(0, 6), v: z3(7, 12), w: z3(0, 6.28) });
    },
    hitze(o) {
      o.teile = Array.from({ length: 70 }, () => ({ w: z3(0, 6.28), r: z3(0.1, 1), v: z3(0.6, 1.6), p: z3(0, 6) }));
      o.bogen = Array.from({ length: 9 }, () => ({ w: z3(0, 6.28), g: z3(0.5, 1.1), p: z3(0, 6), b: z3(0.3, 0.7) }));
    },
    unendlich(o) {
      o.d = z3(-0.14, 0.14);
      o.staub = Array.from({ length: 34 }, () => ({ p: z3(0, 6.28), a: z3(-7, 7), v: z3(0.1, 0.24) }));
    }
  };
  var acht = (p, g) => {
    const c = Math.cos(p), s = Math.sin(p), n = 1 + s * s;
    return [g * c / n, g * 0.95 * s * c / n];
  };
  var MALEN4 = {
    /* Atom im Schalenmodell: jedes Element mit der richtigen Zahl an Elektronen je Schale */
    atom(g, o, w, t) {
      const h = atem3(w, 0.1, 0.16), n = o.schalen.length, x = o.x, y = o.y - 30, R = (i) => 15 + (i + 1) * (n > 4 ? 8.2 : 11);
      schein3(g, x, y, R(n - 1) + 26, o.ton, 0.1 * h);
      g.save();
      g.translate(x, y);
      g.rotate(o.n);
      g.scale(1, 0.8);
      o.schalen.forEach((anzahl, i) => {
        const auf = weich3((w - 0.03 - i * 0.025) / 0.1), r = R(i) * (0.5 + 0.5 * auf), dreh = t * (0.95 - i * 0.11) * (i % 2 ? -1 : 1) + i;
        g.strokeStyle = `hsla(${o.ton},80%,82%,${(0.34 * h * auf).toFixed(3)})`;
        g.lineWidth = 0.6;
        g.beginPath();
        g.arc(0, 0, r, 0, 7);
        g.stroke();
        for (let e = 0; e < anzahl; e++) {
          const a = dreh + e / anzahl * 6.283, ex = Math.cos(a) * r, ey = Math.sin(a) * r;
          g.fillStyle = `hsla(${o.ton},95%,84%,${(0.2 * h * auf).toFixed(3)})`;
          punkt(g, ex, ey, 2.7);
          g.fillStyle = `hsla(${o.ton},95%,92%,${(0.95 * h * auf).toFixed(3)})`;
          punkt(g, ex, ey, 1.05);
        }
      });
      g.restore();
      schein3(g, x, y, 15, 40, 0.4 * h);
      for (const [a, r, art] of o.kern) {
        g.fillStyle = art ? `rgba(255,190,130,${(0.75 * h).toFixed(3)})` : `rgba(190,170,255,${(0.75 * h).toFixed(3)})`;
        punkt(g, x + Math.cos(a + t * 0.3) * r + Math.sin(t * 9 + a) * 0.25, y + Math.sin(a + t * 0.3) * r, 1.25);
      }
      const u = y + R(n - 1) * 0.9 + 16, s = weich3((w - 0.1) / 0.1) * h;
      wort(g, o.zeichen, x, u, 17, `hsla(${o.ton},95%,90%,${(0.95 * s).toFixed(3)})`);
      wort(g, `${o.nr} · ${o.name}`, x, u + 16, 9.5, `hsla(${o.ton},60%,86%,${(0.62 * s).toFixed(3)})`);
    },
    /* Absolute Kälte: die Teilchen zittern immer weniger, ordnen sich zum Gitter, ganz still wird es nie. Am Ende schwingen alle wie eine einzige Welle */
    kaelte(g, o, w, t) {
      const h = atem3(w, 0.07, 0.16), k = weich3(w / 0.72), wild = (1 - k) ** 1.6, x = o.x, y = o.y - 34, eins = weich3((w - 0.6) / 0.16), eis = weich3((w - 0.2) / 0.4);
      schein3(g, x, y, 96, 205, 0.1 * h * (0.4 + k));
      const P = o.gitter.map((p) => [x + p.x + Math.cos(p.w) * 30 * wild + Math.sin(t * p.v + p.p) * (11 * wild + 0.3), y + p.y + Math.sin(p.w) * 30 * wild + Math.cos(t * p.v * 1.1 + p.p) * (11 * wild + 0.3)]);
      if (eis > 0) {
        g.strokeStyle = `rgba(190,226,255,${(0.34 * eis * h).toFixed(3)})`;
        g.lineWidth = 0.6;
        g.beginPath();
        for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.hypot(o.gitter[i].x - o.gitter[j].x, o.gitter[i].y - o.gitter[j].y) < 18) {
          g.moveTo(...P[i]);
          g.lineTo(P[i][0] + (P[j][0] - P[i][0]) * eis, P[i][1] + (P[j][1] - P[i][1]) * eis);
        }
        g.stroke();
        for (let a = 0; a < 6; a++) {
          const c = Math.cos(a * Math.PI / 3), s = Math.sin(a * Math.PI / 3), l = 36 * weich3((w - 0.34) / 0.34), sx = x + c * 53, sy = y + s * 53;
          g.strokeStyle = `rgba(216,238,255,${(0.62 * h).toFixed(3)})`;
          g.lineWidth = 0.8;
          g.beginPath();
          g.moveTo(sx, sy);
          g.lineTo(sx + c * l, sy + s * l);
          for (const q of [0.35, 0.6, 0.82]) for (const v of [-1, 1]) {
            const b = a * Math.PI / 3 + v * 1.05, m = l * (1 - q) * 0.62;
            g.moveTo(sx + c * l * q, sy + s * l * q);
            g.lineTo(sx + c * l * q + Math.cos(b) * m, sy + s * l * q + Math.sin(b) * m);
          }
          g.stroke();
        }
      }
      for (const [px, py] of P) {
        const ton = 205 + 130 * wild;
        g.fillStyle = `hsla(${ton},95%,84%,${(0.16 * h).toFixed(3)})`;
        punkt(g, px, py, 4 + eins * 5);
        g.fillStyle = `hsla(${ton},95%,90%,${(0.92 * h).toFixed(3)})`;
        punkt(g, px, py, 1.35);
      }
      if (eins > 0) for (let i = 0; i < 3; i++) {
        const q = (t * 0.16 + i / 3) % 1;
        g.strokeStyle = `rgba(170,215,255,${(0.42 * Math.sin(Math.PI * q) * eins * h).toFixed(3)})`;
        g.lineWidth = 0.9;
        g.beginPath();
        g.arc(x, y, 8 + q * 84, 0, 7);
        g.stroke();
      }
      wort(g, kelvinText(kelvin(w)), x, y + 108, 14, `rgba(214,236,255,${(0.92 * h).toFixed(3)})`);
      wort(g, w < 0.72 ? "es wird kälter" : "fast −273,15 °C, kälter geht es nicht", x, y + 124, 9.5, `rgba(190,220,255,${(0.6 * h).toFixed(3)})`);
    },
    /* Absolute Hitze: vom Glutrot über Gelb und Weiß zu Blauweiß, die Teilchen werden immer schneller, Bögen aus Plasma, am Ende reines Licht */
    hitze(g, o, w, t) {
      const h = atem3(w, 0.07, 0.16), k = klemm2(w / 0.78), ton = k < 0.5 ? 6 + k * 88 : 50 + weich3((k - 0.5) / 0.5) * 175, hell = 58 + 30 * Math.sin(Math.PI * Math.min(1, k * 0.8)), x = o.x, y = o.y - 34, R = 26 + 30 * k;
      schein3(g, x, y, R * 3, ton, 0.2 * h, hell);
      schein3(g, x, y, R * 1.15 * (1 + Math.sin(t * 6) * 0.03), ton, (0.42 + 0.3 * k) * h, hell + 8);
      for (let f = 0; f < 4; f++) {
        g.strokeStyle = `hsla(${ton - f * 5},100%,${hell}%,${((0.5 - f * 0.1) * h).toFixed(3)})`;
        g.lineWidth = 0.8;
        g.beginPath();
        for (let i2 = 0; i2 <= 90; i2++) {
          const a = i2 / 90 * 6.283, r = R + f * 2.6 + Math.sin(a * 5 + t * (3 + f)) * (2 + 3 * k) + Math.sin(a * 11 - t * 5 + f) * (1.2 + 2.4 * k);
          i2 ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        g.stroke();
      }
      for (const b of o.bogen) {
        const q = Math.max(0, Math.sin(t * 0.8 + b.p)), l = R + 34 * b.g * q * (0.4 + k), a = b.w + t * 0.08;
        if (q < 0.05) continue;
        g.strokeStyle = `hsla(${ton + 8},100%,${hell + 6}%,${(0.6 * q * h).toFixed(3)})`;
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(x + Math.cos(a - b.b / 2) * R, y + Math.sin(a - b.b / 2) * R);
        g.bezierCurveTo(x + Math.cos(a - b.b) * l * 1.2, y + Math.sin(a - b.b) * l * 1.2, x + Math.cos(a + b.b) * l * 1.2, y + Math.sin(a + b.b) * l * 1.2, x + Math.cos(a + b.b / 2) * R, y + Math.sin(a + b.b / 2) * R);
        g.stroke();
      }
      for (const p of o.teile) {
        const q = (p.r + t * p.v * (0.16 + 0.9 * k)) % 1, r = R * 0.4 + q * R * 2, a = p.w + Math.sin(t * p.v + p.p) * 0.2, l = 1 + 11 * k;
        g.strokeStyle = `hsla(${ton + 6},100%,${hell + 8}%,${(0.8 * Math.sin(Math.PI * q) * h).toFixed(3)})`;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        g.lineTo(x + Math.cos(a) * (r + l), y + Math.sin(a) * (r + l));
        g.stroke();
      }
      let i = 0;
      while (i < HITZE.length - 1 && w >= HITZE[i + 1][0]) i++;
      const an = i ? weich3((w - HITZE[i][0]) / 0.04) : 1, ab = i < HITZE.length - 1 ? weich3((HITZE[i + 1][0] - w) / 0.03) : 1, s = h * an * ab;
      wort(g, HITZE[i][1], x, y + 108, 14, `hsla(${ton},100%,88%,${(0.92 * s).toFixed(3)})`);
      wort(g, HITZE[i][2], x, y + 124, 9.5, `hsla(${ton},90%,86%,${(0.62 * s).toFixed(3)})`);
    },
    /* Unendlichkeit: ein Licht läuft die liegende Acht ohne Anfang und Ende, und in ihrer Mitte wächst immer schon die nächste heran */
    unendlich(g, o, w, t) {
      const h = atem3(w, 0.1, 0.16), x = o.x, y = o.y - 30, tief = t * 0.16 % 1;
      g.save();
      g.translate(x, y);
      g.rotate(o.d + Math.sin(t * 0.3) * 0.05);
      schein3(g, 0, 0, 90, 268, 0.09 * h);
      for (let e = 0; e < 5; e++) {
        const s = e + tief - 3, G = 82 * 2.6 ** s, l = weich3((e + tief) / 1.6) * (1 - weich3((s - 0.55) / 1.25));
        if (l <= 0.01 || G < 1) continue;
        for (let f = -2; f <= 2; f++) {
          g.strokeStyle = `hsla(${268 + f * 16 + e * 6},90%,80%,${((f ? 0.24 : 0.6) * l * h).toFixed(3)})`;
          g.lineWidth = f ? 0.6 : 1;
          g.beginPath();
          for (let i = 0; i <= 96; i++) {
            const p = i / 96 * 6.283, [a, b] = acht(p, G * (1 + f * 0.028)), v = Math.sin(p * 3 + t * 1.2 + f * 1.7) * f * G * 0.012;
            i ? g.lineTo(a, b + v) : g.moveTo(a, b + v);
          }
          g.stroke();
        }
        for (let i = 0; i < 26; i++) {
          const p = t * 1.05 + e - i * 0.045, [a, b] = acht(p, G);
          g.fillStyle = `rgba(255,${226 - i * 2},${170 + i * 3},${(0.85 * (1 - i / 26) ** 1.6 * l * h).toFixed(3)})`;
          punkt(g, a, b, Math.max(0.3, Math.min(2.4, G * 0.024)) * (1 - i / 34));
        }
      }
      for (const s of o.staub) {
        const p = s.p + t * s.v, [a, b] = acht(p, 82);
        g.fillStyle = `rgba(226,214,255,${(0.5 * h * (0.4 + 0.6 * Math.sin(t * 2 + s.p) ** 2)).toFixed(3)})`;
        punkt(g, a + s.a, b + s.a * Math.cos(p), 0.8);
      }
      g.restore();
    }
  };

  // src/teile/schoner-wesen.js
  var WECKBAR = ["frost", "wasser", "ranke", "feuer", "kaelte", "hitze", "falter", "gluehen", "biene", "kaefer", "ameisen", "spinne", "qualle", "wal", "guck", "komet", "schiff", "sonde", "formel", "paar", "atom", "unendlich", "konfetti"];
  var LEBEN = { ...LEBEN2, ...LEBEN3, ...LEBEN4, frost: 7, wasser: 5, ranke: 11, falter: 9, gluehen: 9, feuer: 5.5, sonne: 3.4 };
  var z4 = (a, b) => a + Math.random() * (b - a);
  var weich4 = (w) => {
    w = Math.max(0, Math.min(1, w));
    return w * w * (3 - 2 * w);
  };
  var atem4 = (w, an = 0.15, aus = 0.25) => w <= 0 || w >= 1 ? 0 : Math.min(weich4(w / an), weich4((1 - w) / aus));
  function entstehen(art, x, y, breit, zeit) {
    const o = { art, x, y, breit: Math.max(40, Math.min(170, breit || 80)), ab: zeit, dauer: LEBEN[art] };
    const anlegen = ANLEGEN[art] || ANLEGEN3[art] || ANLEGEN4[art];
    if (anlegen) anlegen(o);
    if (art === "frost") o.kristalle = Array.from({ length: 4 }, (_, i) => ({ x: (i / 3 - 0.5) * o.breit + z4(-6, 6), y: z4(-9, 9), r: z4(9, 21), d: z4(0, 1), v: z4(0, 0.18), aeste: Array.from({ length: 3 }, (_2, k) => [0.35 + k * 0.22, z4(0.22, 0.4) * (1 - k * 0.2)]) }));
    if (art === "wasser") o.tropfen = Array.from({ length: 7 }, () => ({ w: z4(-2.6, -0.5), v: z4(16, 40), d: z4(0, 0.25) }));
    if (art === "ranke") {
      const P = [[0, 0]];
      let w = -Math.PI / 2 + z4(-0.5, 0.5), s = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < 26; i++) {
        w += s * 0.075 + Math.sin(i * 0.5) * 0.07;
        const [a, b] = P[i];
        P.push([a + Math.cos(w) * 4.2, b + Math.sin(w) * 4.2]);
      }
      o.stiel = P;
      o.blaetter = [5, 9, 13, 17, 21].map((i, k) => ({ i, s: k % 2 ? 1 : -1, g: z4(8, 13) }));
      o.ton = [322, 268, 38, 205][Math.floor(z4(0, 4))];
      o.fall = Array.from({ length: 6 }, () => ({ x: z4(-34, 34), v: z4(0.6, 1.2), w: z4(0, 6) }));
    }
    if (art === "falter") {
      o.ton = [268, 205, 40, 318][Math.floor(z4(0, 4))];
      o.w = z4(0, 6.28);
      o.sx = Math.random() < 0.5 ? 1 : -1;
      o.g = z4(0.8, 1.2);
    }
    if (art === "gluehen") o.punkte = Array.from({ length: 8 }, () => ({ w: z4(0, 6.28), r: z4(20, 85), v: z4(0.25, 0.7) * (Math.random() < 0.5 ? 1 : -1), p: z4(0, 6.28), h: z4(-46, 26), t: z4(52, 88) }));
    if (art === "feuer") {
      o.zungen = Array.from({ length: 11 }, (_, i) => ({ x: (i / 10 - 0.5) * o.breit * 0.8, h: z4(9, 22) * (1.15 - Math.abs(i / 10 - 0.5) * 1.4), p: z4(0, 6.28) }));
      o.glut = Array.from({ length: 10 }, () => ({ x: z4(-0.4, 0.4) * o.breit, d: z4(0, 0.5), v: z4(30, 70), p: z4(0, 6) }));
    }
    if (art === "sonne") {
      o.w0 = z4(0, 6.28);
      o.r0 = z4(125, 185);
      o.g = z4(5, 9);
      o.ton = z4(28, 48);
    }
    return o;
  }
  var linie = (g, farbe, breite) => {
    g.strokeStyle = farbe;
    g.lineWidth = breite;
  };
  var schein4 = (g, x, y, r, ton, h, hell = 70) => {
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, `hsla(${ton},95%,${hell}%,${h})`);
    s.addColorStop(1, `hsla(${ton},95%,${hell}%,0)`);
    g.fillStyle = s;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  var MALEN = {
    ...MALEN2,
    ...MALEN3,
    ...MALEN4,
    frost(g, o, w) {
      const h = atem4(w, 0.12, 0.35);
      for (const k of o.kristalle) {
        const auf = weich4((w - k.v) / 0.34), r = k.r * auf;
        linie(g, `rgba(205,232,255,${(0.62 * h).toFixed(3)})`, 0.7);
        g.beginPath();
        for (let a = 0; a < 6; a++) {
          const c = Math.cos(k.d + a * Math.PI / 3), s = Math.sin(k.d + a * Math.PI / 3), x = o.x + k.x, y = o.y + k.y;
          g.moveTo(x, y);
          g.lineTo(x + c * r, y + s * r);
          for (const [ort, l] of k.aeste) for (const v of [-1, 1]) {
            const b = k.d + a * Math.PI / 3 + v * 1.05, q = r * ort;
            g.moveTo(x + c * q, y + s * q);
            g.lineTo(x + c * q + Math.cos(b) * r * l, y + s * q + Math.sin(b) * r * l);
          }
        }
        g.stroke();
        schein4(g, o.x + k.x, o.y + k.y, k.r * 1.6, 205, 0.1 * h);
      }
    },
    wasser(g, o, w, t) {
      const h = atem4(w, 0.06, 0.4);
      for (let i = 0; i < 5; i++) {
        const q = w * 1.7 - i * 0.16;
        if (q <= 0 || q > 1) continue;
        linie(g, `rgba(125,205,255,${(0.5 * (1 - q) * h).toFixed(3)})`, 0.9);
        g.beginPath();
        g.ellipse(o.x, o.y + 6, 8 + q * o.breit * 0.75, (8 + q * o.breit * 0.75) * 0.3, 0, 0, 7);
        g.stroke();
      }
      linie(g, `rgba(150,220,255,${(0.42 * h).toFixed(3)})`, 0.8);
      for (let k = 0; k < 2; k++) {
        g.beginPath();
        for (let x = -o.breit / 2; x <= o.breit / 2; x += 5) {
          const y = o.y + 13 + k * 4 + Math.sin(x * 0.09 + t * 2.4 + k * 1.7) * 2.2 * Math.cos(x / o.breit * Math.PI);
          x === -o.breit / 2 ? g.moveTo(o.x + x, y) : g.lineTo(o.x + x, y);
        }
        g.stroke();
      }
      for (const d of o.tropfen) {
        const q = (w - d.d) * 3.2;
        if (q < 0 || q > 1) continue;
        g.fillStyle = `rgba(190,232,255,${(0.8 * (1 - q)).toFixed(3)})`;
        g.beginPath();
        g.arc(o.x + Math.cos(d.w) * d.v * q, o.y + Math.sin(d.w) * d.v * q + 46 * q * q, 1.3, 0, 7);
        g.fill();
      }
    },
    ranke(g, o, w, t) {
      const h = atem4(w, 0.03, 0.2), n = Math.floor(o.stiel.length * weich4(w / 0.38)), wiege = (i) => Math.sin(t * 0.9 + i * 0.1) * i * 0.05;
      if (n < 2) return;
      linie(g, `rgba(120,214,140,${(0.68 * h).toFixed(3)})`, 1);
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const [x, y] = o.stiel[i];
        i ? g.lineTo(o.x + x + wiege(i), o.y + y) : g.moveTo(o.x + x, o.y + y);
      }
      g.stroke();
      for (const b of o.blaetter) {
        const auf2 = weich4((n - b.i) / 6);
        if (!auf2) continue;
        const [x, y] = o.stiel[b.i], l = b.g * auf2;
        g.save();
        g.translate(o.x + x + wiege(b.i), o.y + y);
        g.rotate(b.s * 0.9 + Math.sin(t + b.i) * 0.08);
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(b.s * l * 0.5, -l * 0.55, b.s * l, 0);
        g.quadraticCurveTo(b.s * l * 0.5, l * 0.35, 0, 0);
        g.fillStyle = `rgba(96,200,124,${(0.2 * h).toFixed(3)})`;
        g.fill();
        linie(g, `rgba(140,226,158,${(0.6 * h).toFixed(3)})`, 0.7);
        g.stroke();
        g.restore();
      }
      const auf = weich4((w - 0.36) / 0.16), welk = weich4((w - 0.7) / 0.22), [sx, sy] = o.stiel[o.stiel.length - 1], bx = o.x + sx + wiege(25), by = o.y + sy;
      if (!auf) return;
      if (welk < 1) for (let i = 0; i < 7; i++) {
        const a = i / 7 * 6.283 + t * 0.12, l = 11 * auf * (1 - welk * 0.5);
        g.save();
        g.translate(bx, by);
        g.rotate(a);
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(-l * 0.45, -l * 0.5, -l * 0.3, -l, 0, -l);
        g.bezierCurveTo(l * 0.3, -l, l * 0.45, -l * 0.5, 0, 0);
        g.fillStyle = `hsla(${o.ton},85%,72%,${(0.26 * h * (1 - welk)).toFixed(3)})`;
        g.fill();
        linie(g, `hsla(${o.ton},90%,82%,${(0.7 * h * (1 - welk)).toFixed(3)})`, 0.7);
        g.stroke();
        g.restore();
      }
      schein4(g, bx, by, 5 * auf, 48, 0.8 * h * (1 - welk));
      if (welk > 0) for (const f of o.fall) {
        const q = weich4((w - 0.7) / 0.3) * f.v;
        g.save();
        g.translate(bx + f.x * q + Math.sin(t * 1.6 + f.w) * 7, by + 85 * q);
        g.rotate(t + f.w);
        g.fillStyle = `hsla(${o.ton},85%,80%,${(0.6 * Math.max(0, 1 - q)).toFixed(3)})`;
        g.beginPath();
        g.ellipse(0, 0, 3.4, 1.7, 0, 0, 7);
        g.fill();
        g.restore();
      }
    },
    falter(g, o, w, t) {
      const h = atem4(w, 0.1, 0.2), q = w * 6.5, x = o.x + o.sx * (w * 230 + Math.sin(q * 1.3 + o.w) * 34 - Math.sin(o.w) * 34), y = o.y - w * 95 + Math.sin(q * 2.1) * 24, schlag = 0.28 + 0.72 * Math.abs(Math.sin(t * 7 + o.w));
      o.ex = x;
      o.ey = y;
      g.save();
      g.translate(x, y);
      g.rotate(o.sx * 0.45 + Math.sin(q * 2.1) * 0.2);
      g.scale(o.g, o.g);
      for (const s of [-1, 1]) {
        g.save();
        g.scale(s * schlag, 1);
        g.beginPath();
        g.moveTo(0, -1);
        g.bezierCurveTo(4, -13, 16, -13, 14, -4);
        g.bezierCurveTo(13, 0, 6, 1, 0, 1);
        g.moveTo(0, 1);
        g.bezierCurveTo(7, 1, 12, 5, 9, 10);
        g.bezierCurveTo(6, 13, 2, 7, 0, 2);
        g.fillStyle = `hsla(${o.ton},85%,68%,${(0.24 * h).toFixed(3)})`;
        g.fill();
        linie(g, `hsla(${o.ton},92%,82%,${(0.85 * h).toFixed(3)})`, 0.8);
        g.stroke();
        g.beginPath();
        g.moveTo(1, -1);
        g.lineTo(11, -7);
        g.moveTo(1, 0);
        g.lineTo(12, -3);
        g.moveTo(1, 2);
        g.lineTo(7, 8);
        linie(g, `hsla(${o.ton},92%,84%,${(0.35 * h).toFixed(3)})`, 0.5);
        g.stroke();
        g.restore();
      }
      linie(g, `rgba(240,232,255,${(0.8 * h).toFixed(3)})`, 1.1);
      g.beginPath();
      g.moveTo(0, -4);
      g.lineTo(0, 6);
      g.stroke();
      linie(g, `rgba(240,232,255,${(0.6 * h).toFixed(3)})`, 0.5);
      g.beginPath();
      g.moveTo(0, -4);
      g.quadraticCurveTo(-2, -8, -4, -9);
      g.moveTo(0, -4);
      g.quadraticCurveTo(2, -8, 4, -9);
      g.stroke();
      g.restore();
    },
    gluehen(g, o, w, t) {
      const h = atem4(w, 0.2, 0.3);
      for (const p of o.punkte) {
        const a = p.w + t * p.v, x = o.x + Math.cos(a) * p.r * (0.4 + w), y = o.y + p.h + Math.sin(a * 1.7) * 18 - w * 26, l = h * (0.25 + 0.75 * Math.max(0, Math.sin(t * 1.8 + p.p)) ** 2);
        schein4(g, x, y, 8, p.t, 0.38 * l);
        g.fillStyle = `hsla(${p.t},95%,84%,${(0.95 * l).toFixed(3)})`;
        g.beginPath();
        g.arc(x, y, 1.2, 0, 7);
        g.fill();
      }
    },
    feuer(g, o, w, t) {
      const h = atem4(w, 0.18, 0.4);
      schein4(g, o.x, o.y - 4, o.breit * 0.5, 24, 0.1 * h, 58);
      for (const f of o.zungen) for (let k = 0; k < 2; k++) {
        const l = f.h * h * (0.72 + 0.28 * Math.sin(t * 7 + f.p)) * (1 - k * 0.42), x = o.x + f.x, y = o.y - 7, n = Math.sin(t * 4.3 + f.p) * 3.4, b = 3.4 - k * 1.5;
        linie(g, `hsla(${k ? 50 : 24},100%,${k ? 76 : 63}%,${(0.62 * h).toFixed(3)})`, 0.8);
        g.beginPath();
        g.moveTo(x - b, y);
        g.quadraticCurveTo(x - b * 1.3 + n * 0.3, y - l * 0.5, x + n, y - l);
        g.quadraticCurveTo(x + b * 1.3 + n * 0.3, y - l * 0.45, x + b, y);
        g.stroke();
      }
      for (const e of o.glut) {
        const q = (w - e.d) * 2;
        if (q < 0 || q > 1) continue;
        g.fillStyle = `hsla(${34 - q * 18},100%,68%,${(0.9 * (1 - q)).toFixed(3)})`;
        g.beginPath();
        g.arc(o.x + e.x + Math.sin(t * 2 + e.p) * 6, o.y - 10 - e.v * q, 1.1, 0, 7);
        g.fill();
      }
    },
    /* Kleine Sonne: kreist um das schwarze Loch (x, y) und wird hineingezogen */
    sonne(g, o, w, t) {
      const zug2 = weich4((w - 0.12) / 0.86), r = o.r0 * (1 - zug2) + 6, a = o.w0 + w * 2 + zug2 * zug2 * 7, h = atem4(w, 0.14, 0.08);
      for (let i = 9; i >= 0; i--) {
        const v = Math.max(0, w - i * 0.012), zv = weich4((v - 0.12) / 0.86), rv = o.r0 * (1 - zv) + 6, av = o.w0 + v * 2 + zv * zv * 7;
        g.fillStyle = `hsla(${o.ton},100%,70%,${(0.05 * h * (10 - i) / 5).toFixed(3)})`;
        g.beginPath();
        g.arc(o.x + Math.cos(av) * rv, o.y + Math.sin(av) * rv * 0.62, o.g * 0.7, 0, 7);
        g.fill();
      }
      const x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r * 0.62, k = o.g * (1 - zug2 * 0.55);
      schein4(g, x, y, k * 3.4, o.ton, 0.5 * h, 64);
      g.fillStyle = `hsla(${o.ton + 8},100%,86%,${(0.9 * h).toFixed(3)})`;
      g.beginPath();
      g.arc(x, y, k * 0.62, 0, 7);
      g.fill();
      linie(g, `hsla(${o.ton},100%,76%,${(0.5 * h).toFixed(3)})`, 0.6);
      g.beginPath();
      for (let i = 0; i < 14; i++) {
        const b = i / 14 * 6.283 + t * 0.4, l = k * (1.5 + 0.5 * Math.sin(t * 5 + i * 2));
        g.moveTo(x + Math.cos(b) * k * 0.95, y + Math.sin(b) * k * 0.95);
        g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l);
      }
      g.stroke();
    }
  };
  function zeichnen(g, o, zeit) {
    const w = (zeit - o.ab) / o.dauer;
    if (w >= 1) return false;
    if (w > 0) MALEN[o.art](g, o, w, zeit);
    return true;
  }

  // src/teile/gaeste.js
  window.schonerKontor = { entstehen, zeichnen, WECKBAR, LEBEN };
})();
