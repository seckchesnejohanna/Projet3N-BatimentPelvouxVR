// Étage 1 du hall B, d'après la carte « Bât. B » (coursive, 2 vides sur RDC, salles Bx101 à Bx154).
// À charger APRÈS hall-b.js : il complète window.HallB sans modifier hall-b.js.
//   - ajoute les couloirs, 20 salles (portes bleues, 2 à 3 vitres de 1 m × 0,75 m, tables et chaises),
//   - rend praticables les 3 escaliers : grand escalier central, escalier ouest (en U), colimaçon sud-est,
//   - remplace HallB.collide pour gérer le niveau (rez-de-chaussée / étage / marches),
//   - retire de l'ancien décor la façade fermée autour de l'atrium (elle est reconstruite ici avec de vraies portes).
// Les coordonnées « px » sont celles du plan du hall B (même repère que hall-b.js).
(function (root) {
  const HB = root.HallB;
  if (!HB) { console.warn("[étage] hall-b.js doit être chargé avant hall-b-etage.js"); return; }
  const { X, Z, PX, PY, KX, KY } = HB;

  // ---- Réglages faciles à modifier ----
  const KEY_ROOMS = ["Bx101", "Bx103", "Bx148", "Bx152", "Bx142", "Bx139"]; // salles dont la porte s'ouvre à l'approche
  const DOOR_COLOR = "#2a9aa6";   // couleur des portes (bleu canard comme sur les photos)
  const FLOOR_ROOM = "#4f7d66", FLOOR_CORR = "#2f7f74";

  const near = (a, b, e = 0.02) => Math.abs(a - b) < e;
  // Niveau du sol de l'étage (UP) et hauteur du plafond du rez-de-chaussée (H1) : lus dans le décor réel de hall-b.js,
  // pour que l'étage soit toujours exactement au niveau de la passerelle, quelle que soit la version de hall-b.js.
  const detect = () => {
    let up = null, h1 = null, how = "valeur par défaut";
    for (const b of HB.boxes) {
      if (up === null && near(b.s[1], 0.012, 0.0006) && near(b.s[2], 0.3, 0.006) && b.s[0] > 5) { up = b.p[1] - 0.008; how = "bande de la passerelle"; }
      if (h1 === null && near(b.s[1], 0.08, 0.001) && b.c === "#f2f2ee" && b.s[0] > 10) h1 = b.p[1] - 0.04;
    }
    if (up === null) for (const b of HB.boxes) if (near(b.s[1], 0.36, 0.001) && near(b.s[2], 1.3, 0.01) && b.s[0] > 5) { up = b.p[1] + 0.18; how = "dalle de la coursive"; break; }
    return { up: up === null ? 3.8 : Math.round(up * 1000) / 1000, h1: h1 === null ? 3.6 : Math.round(h1 * 1000) / 1000, how };
  };
  const LV = detect();
  const UP = LV.up, H1 = LV.h1, H = HB.H || 7.6, T = 0.18, R = 0.28, CEIL = Math.min(UP + 3.0, H - 0.4);
  console.info(`[étage] sol de l'étage détecté à ${UP} m (${LV.how}), plafond du rez à ${H1} m`);
  const WHITE = "#e6e1d8", RAIL = "#12717c", WOOD = "#9a5a26";

  // ---------------------------------------------------------------------------------------------
  //  Plan de l'étage (px)
  // ---------------------------------------------------------------------------------------------
  const ATR = [212, 200, 426, 715];                      // atrium (ouvert sur 2 niveaux)
  const GX = 1.3 / KX, GY = 1.3 / KY;                    // coursive de 1,30 m autour de l'atrium
  const BRY = 549, BRH = 2.0 / KY;                       // passerelle est-ouest (bord sud, largeur 2 m)
  const RING = [
    [ATR[0], ATR[1], ATR[0] + GX, ATR[3]], [ATR[2] - GX, ATR[1], ATR[2], ATR[3]],
    [ATR[0] + GX, ATR[1], ATR[2] - GX, ATR[1] + GY], [ATR[0] + GX, ATR[3] - GY, ATR[2] - GX, ATR[3]],
    [ATR[0] + GX, BRY - BRH, ATR[2] - GX, BRY],
  ];
  const VOIDS = [[ATR[0] + GX, ATR[1] + GY, ATR[2] - GX, BRY - BRH], [ATR[0] + GX, BRY, ATR[2] - GX, ATR[3] - GY]];

  // colimaçon sud-est (dans la tour d'acier du rez-de-chaussée)
  const SP = { cx: 609, cy: 627.5, Ro: 0.95, Ri: 0.3 };
  const SPX = X(SP.cx), SPZ = Z(SP.cy);
  const SPHOLE = [SP.cx - SP.Ro / KX, SP.cy - SP.Ro / KY, SP.cx + SP.Ro / KX, SP.cy + SP.Ro / KY];

  // escalier ouest (en U) et grand escalier droit : mêmes emprises que hall-b.js
  const WS = { r: [13, 177, 48, 233], dir: 1, side: 1 };
  const GS = { r: [333, BRY, 368, 634] };

  const FLOORS = [ // couloirs (sol vert-bleu)
    [10, 130, 246, 164],      // couloir nord-ouest
    [10, 164, 52, 177],       // palier de l'escalier ouest
    [212, 164, 246, 200],     // liaison avec la coursive
    [426, 166, 631, 200],     // couloir nord-est
    [426, 200, 460, 234],     // liaison avec la coursive
    [426, 611, 567, 645],     // couloir sud-est
    [567, 611, SPHOLE[0], 645], [SPHOLE[0], 611, 631, SPHOLE[1]], [SPHOLE[0], SPHOLE[3], 631, 645], [SPHOLE[2], SPHOLE[1], 631, SPHOLE[3]], // tour du colimaçon
  ];
  const HOLES = [WS.r, SPHOLE];

  // [nom, x1, y1, x2, y2, mur de la porte (n/s/e/w), position de la porte le long du mur (px)]
  const ROOMS = [
    ["Bx101", 10, 60, 130, 130, "s", 70], ["Bx102", 130, 60, 246, 130, "s", 188],
    ["Bx103", 246, 80, 336, 200, "s", 291], ["Bx104", 336, 80, 426, 200, "s", 381],
    ["Bx105", 426, 80, 516, 166, "s", 471], ["Bx106", 516, 80, 631, 166, "s", 573],
    ["Bx150", 52, 164, 212, 238, "e", 220], ["Bx149", 52, 238, 212, 332, "e", 285], ["Bx148", 52, 332, 212, 424, "e", 378],
    ["Bx147", 52, 424, 212, 520, "e", 472], ["Bx146", 52, 520, 212, 615, "e", 567], ["Bx145", 52, 615, 212, 715, "e", 665],
    ["Bx154", 426, 234, 520, 325, "w", 280], ["Bx153", 426, 325, 520, 416, "w", 370],
    ["Bx152", 426, 416, 520, 507, "w", 462], ["Bx151", 426, 507, 520, 598, "w", 575],
    ["Bx140", 426, 645, 520, 740, "n", 473], ["Bx139", 520, 645, 631, 740, "n", 543],
    ["Bx142", 212, 715, 320, 800, "n", 266], ["Bx141", 320, 715, 426, 800, "n", 373],
  ];
  const rr = (i) => ROOMS[i].slice(1, 5);

  // ---------------------------------------------------------------------------------------------
  //  Nettoyage de hall-b.js : façade fermée autour de l'atrium, côté ouest de la tour d'escalier, solides des escaliers
  // ---------------------------------------------------------------------------------------------
  const tz = Z(627.5), txW = X(590);
  const ax1 = X(212), ax2 = X(426), az1 = Z(200), az2 = Z(715);        // atrium (px 212..426 x 200..715)
  for (let i = HB.boxes.length - 1; i >= 0; i--) {
    const b = HB.boxes[i], [bx, y, bz] = b.p;
    // ancien décor de l'étage collé à l'atrium (mur, portes et fenêtres décoratives) : remplacé par les vraies salles
    const band = y > H1 + 0.1 && ((Math.min(Math.abs(bx - ax1), Math.abs(bx - ax2)) < 0.2 && bz > az1 - 0.1 && bz < az2 + 0.1) ||
                                  (Math.min(Math.abs(bz - az1), Math.abs(bz - az2)) < 0.2 && bx > ax1 - 0.1 && bx < ax2 + 0.1));
    const towerWest = y < H1 + 0.1 && Math.abs(bx - txW) < 0.06 && Math.abs(bz - tz) < 0.6; // l'entrée du colimaçon doit rester libre
    if (band || towerWest) HB.boxes.splice(i, 1);
  }
  // Tour du colimaçon : on ne garde que l'escalier (plus d'ossature bleu canard, de tôles ni de porte ; les murs de la petite pièce restent)
  {
    const tx1 = X(590) - 0.3, tx2 = X(628) + 0.3, tz1 = Z(614) - 0.3, tz2 = Z(641) + 0.3;
    const dcx = X(580), dcz = Z(639);                                    // porte inclinée de la tour (580, 639)
    for (let i = HB.boxes.length - 1; i >= 0; i--) {
      const b = HB.boxes[i], [bx, by, bz] = b.p;
      const steel = bx > tx1 && bx < tx2 && bz > tz1 && bz < tz2 && by < H1 + 0.1 && (b.c === "#2a9aa6" || b.c === "#8fb7bc" || b.c === "#1f6f78");
      const doorFrame = Math.abs(bx - dcx) < 1.4 && Math.abs(bz - dcz) < 1.4 && by > 0.3 && (b.c === "#2a9aa6" || b.c === WOOD);
      if (steel || doorFrame) HB.boxes.splice(i, 1);
    }
    (HB.leaves || []).forEach((l) => { if (near(l.px, 580, 0.6) && near(l.py, 639, 0.6)) l.hidden = true; }); // vantail supprimé
  }
  // Trémies dans le plafond du rez-de-chaussée : les escaliers le traversent
  const cutCeiling = (px1, py1, px2, py2) => {
    const hx1 = X(px1), hx2 = X(px2), hz1 = Z(py1), hz2 = Z(py2);
    for (let i = HB.boxes.length - 1; i >= 0; i--) {
      const b = HB.boxes[i];
      if (b.c !== "#f2f2ee" || !near(b.p[1], H1 + 0.04, 0.01) || !near(b.s[1], 0.08, 0.001)) continue;
      const x1 = b.p[0] - b.s[0] / 2, x2 = b.p[0] + b.s[0] / 2, z1 = b.p[2] - b.s[2] / 2, z2 = b.p[2] + b.s[2] / 2;
      if (hx2 <= x1 || hx1 >= x2 || hz2 <= z1 || hz1 >= z2) continue;
      HB.boxes.splice(i, 1);
      [[x1, z1, x2, hz1], [x1, hz2, x2, z2], [x1, Math.max(z1, hz1), hx1, Math.min(z2, hz2)], [hx2, Math.max(z1, hz1), x2, Math.min(z2, hz2)]]
        .forEach(([a, c, e, f]) => { if (e - a > 0.01 && f - c > 0.01) HB.boxes.push({ t: "b", p: [(a + e) / 2, H1 + 0.04, (c + f) / 2], s: [e - a, 0.08, f - c], c: "#f2f2ee", r: [0, 0, 0] }); });
    }
  };
  cutCeiling(13, 177, 48, 233);
  cutCeiling(SPHOLE[0] - 4, SPHOLE[1] - 4, SPHOLE[2] + 4, SPHOLE[3] + 4);
  const dropSolids = (px1, py1, px2, py2) => { // segments de collision (épaisseur 0) d'un rectangle de meuble
    const xa = Math.min(X(px1), X(px2)) - 0.03, xb = Math.max(X(px1), X(px2)) + 0.03;
    const za = Math.min(Z(py1), Z(py2)) - 0.03, zb = Math.max(Z(py1), Z(py2)) + 0.03;
    const inside = (x, z) => x >= xa && x <= xb && z >= za && z <= zb;
    for (let i = HB.solids.length - 1; i >= 0; i--) {
      const s = HB.solids[i];
      if (s[4] === 0 && inside(s[0], s[1]) && inside(s[2], s[3])) HB.solids.splice(i, 1);
    }
  };
  dropSolids(...WS.r);                 // escalier ouest
  dropSolids(333, 588, 368, 634);      // pied du grand escalier
  dropSolids(590, 614, 628, 641);      // tour du colimaçon

  // ---------------------------------------------------------------------------------------------
  //  Primitives (mêmes conventions que hall-b.js : t = b|c|s, position, taille, couleur, rotation)
  // ---------------------------------------------------------------------------------------------
  const prim = [];
  const add = (t, x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) => prim.push({ t, p: [x, y, z], s: [w, h, d], c, r: [rx, ry, rz] });
  const box = (...a) => add("b", ...a);
  const cyl = (...a) => add("c", ...a);
  const local = (ox, oz, a) => (t, x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) =>
    add(t, ox + x * Math.cos(a) + z * Math.sin(a), y, oz - x * Math.sin(a) + z * Math.cos(a), w, h, d, c, ry + a, rx, rz);
  const upperSolids = [];     // [ax, az, bx, bz, demi-épaisseur] : murs et meubles de l'étage
  const doors = [];           // vantaux : voir composant hallb-udoors
  const plates = [];          // plaques de salles (texte)

  // dalle de plancher : de la face haute du plafond du rez-de-chaussée jusqu'au sol de l'étage
  const slab = (cx, cz, w, d, c) => box(cx, (H1 + 0.08 + UP - 0.005) / 2, cz, w, UP - 0.005 - (H1 + 0.08), d, c);
  // tronçon de mur vertical entre deux hauteurs (relatives à l'étage)
  function piece(ax, az, bx, bz, y0, y1, c, t = T) {
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.02 || y1 - y0 < 0.01) return;
    box((ax + bx) / 2, UP + (y0 + y1) / 2, (az + bz) / 2, L, y1 - y0, t, c, -Math.atan2(bz - az, bx - ax));
  }
  function seg3(p, q, th, c) { // barre inclinée entre deux points 3D
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz);
    box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, th, th, L, c, Math.atan2(dx, dz), -Math.asin(dy / L));
  }

  // mur de (ax,az) à (bx,bz) avec ouvertures : ops = [{ t0, t1, y0, y1, kind: "door" | "win", open }]
  function wall(ax, az, bx, bz, top, ops) {
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.02) return;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    const P = (t) => [ax + ux * t, az + uz * t];
    ops = ops.slice().sort((m, n) => m.t0 - n.t0);
    const full = (t0, t1) => { if (t1 - t0 > 0.01) { const [x0, z0] = P(t0), [x1, z1] = P(t1); piece(x0, z0, x1, z1, 0, top, WHITE); } };
    let s = 0;
    ops.forEach((o) => {
      full(s, o.t0);
      const [x0, z0] = P(o.t0), [x1, z1] = P(o.t1);
      if (o.y0 > 0) piece(x0, z0, x1, z1, 0, o.y0, WHITE);
      if (o.y1 < top) piece(x0, z0, x1, z1, o.y1, top, WHITE);
      const ry = -Math.atan2(uz, ux), [cx, cz] = P((o.t0 + o.t1) / 2), w = o.t1 - o.t0;
      if (o.kind === "door") {
        [o.t0, o.t1].forEach((t) => { const [x, z] = P(t); box(x, UP + 1.17, z, 0.09, 2.34, T + 0.06, WOOD, ry); });
        box(cx, UP + 2.34, cz, w + 0.18, 0.09, T + 0.06, WOOD, ry);
      } else { // vitre 1 m × 0,75 m à cadre bois
        const hgt = o.y1 - o.y0;
        box(cx, UP + o.y1 + 0.025, cz, w + 0.1, 0.05, T + 0.06, WOOD, ry);
        box(cx, UP + o.y0 - 0.025, cz, w + 0.1, 0.05, T + 0.08, WOOD, ry);
        [o.t0, o.t1].forEach((t) => { const [x, z] = P(t); box(x, UP + (o.y0 + o.y1) / 2, z, 0.05, hgt + 0.1, T + 0.06, WOOD, ry); });
        box(cx, UP + (o.y0 + o.y1) / 2, cz, w, hgt, 0.02, "#cfe3e866", ry); // vitre transparente
      }
      s = o.t1;
    });
    full(s, L);
    // collisions : plein, sauf les portes qui s'ouvrent à l'approche
    let q = 0;
    const addSolid = (t0, t1) => { if (t1 - t0 > 0.02) { const [x0, z0] = P(t0), [x1, z1] = P(t1); upperSolids.push([x0, z0, x1, z1, T / 2]); } };
    ops.filter((o) => o.kind === "door" && o.open).forEach((o) => { addSolid(q, o.t0); q = o.t1; });
    addSolid(q, L);
  }

  function railRun(ax, az, bx, bz) { // garde-corps bleu canard autour des trémies
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.05) return;
    [1.05, 0.75, 0.15].forEach((y) => piece(ax, az, bx, bz, y - 0.025, y + 0.025, RAIL, 0.05));
    piece(ax, az, bx, bz, 0.22, 0.68, "#3d8f98", 0.015);
    const n = Math.max(1, Math.round(L / 1.5));
    for (let i = 0; i <= n; i++) box(ax + ((bx - ax) * i) / n, UP + 0.55, az + ((bz - az) * i) / n, 0.06, 1.1, 0.06, RAIL);
  }

  // ---------------------------------------------------------------------------------------------
  //  Grille de cases : sol, vide, trémie, salle
  // ---------------------------------------------------------------------------------------------
  const inR = ([x1, y1, x2, y2], x, y) => x > x1 && x < x2 && y > y1 && y < y2;
  const inRI = ([x1, y1, x2, y2], x, y) => x >= x1 - 1e-6 && x <= x2 + 1e-6 && y >= y1 - 1e-6 && y <= y2 + 1e-6;
  const roomIdx = (x, y) => { for (let i = 0; i < ROOMS.length; i++) if (inR(rr(i), x, y)) return i; return -1; };
  function kind(x, y) {
    if (HOLES.some((r) => inR(r, x, y))) return "hole";
    if (VOIDS.some((r) => inR(r, x, y))) return "void";
    if (RING.some((r) => inR(r, x, y))) return "ring";
    if (FLOORS.some((r) => inR(r, x, y))) return "floor";
    if (roomIdx(x, y) >= 0) return "room";
    return "none";
  }
  const uniq = (a) => [...new Set(a.map((v) => Math.round(v * 1000) / 1000))].sort((m, n) => m - n);
  const allRects = [...ROOMS.map((r) => r.slice(1, 5)), ...FLOORS, ...HOLES, ...VOIDS, ...RING];
  const gx = uniq(allRects.flatMap((r) => [r[0], r[2]])), gy = uniq(allRects.flatMap((r) => [r[1], r[3]]));

  const onFacade = (o, at, mid) => o === "v"
    ? (near(at, ATR[0], 0.05) || near(at, ATR[2], 0.05)) && mid > ATR[1] && mid < ATR[3]
    : (near(at, ATR[1], 0.05) || near(at, ATR[3], 0.05)) && mid > ATR[0] && mid < ATR[2];

  const stores = { wall: {}, rail: {}, room: {} };
  const keep = (store, key, a, b) => (store[key] || (store[key] = [])).push([a, b]);
  for (let i = 0; i < gx.length - 1; i++)
    for (let j = 0; j < gy.length - 1; j++) {
      const mx = (gx[i] + gx[i + 1]) / 2, my = (gy[j] + gy[j + 1]) / 2, k = kind(mx, my);
      if (k !== "floor" && k !== "ring" && k !== "room") continue;
      const id = k === "room" ? roomIdx(mx, my) : -1;
      [["v", gx[i], gy[j], gy[j + 1], -1, gx[i] - 0.02, my], ["v", gx[i + 1], gy[j], gy[j + 1], 1, gx[i + 1] + 0.02, my],
       ["h", gy[j], gx[i], gx[i + 1], -1, mx, gy[j] - 0.02], ["h", gy[j + 1], gx[i], gx[i + 1], 1, mx, gy[j + 1] + 0.02]]
        .forEach(([o, at, a, b, out, sx, sy]) => {
          const nk = kind(sx, sy), mid = (a + b) / 2;
          if (k === "room") {
            const nid = nk === "room" ? roomIdx(sx, sy) : -1;
            if (nid === id || (nid >= 0 && nid < id)) return; // mur commun : dessiné une seule fois
            keep(stores.room, [id, o, Math.round(at * 100) / 100, out, onFacade(o, at, mid) ? 1 : 0].join("|"), a, b);
            return;
          }
          if (nk === "floor" || nk === "ring" || nk === "room" || nk === "void") return;
          if (nk === "hole") keep(stores.rail, [o, Math.round(at * 100) / 100, out].join("|"), a, b);
          else keep(stores.wall, [o, Math.round(at * 100) / 100, out, k === "ring" ? 1 : 0].join("|"), a, b);
        });
    }
  const merge = (list) => {
    list.sort((m, n) => m[0] - n[0]);
    const out = [list[0].slice()];
    list.slice(1).forEach(([a, b]) => { const l = out[out.length - 1]; if (a - l[1] < 0.01) l[1] = Math.max(l[1], b); else out.push([a, b]); });
    return out;
  };
  const ends = (o, at, a, b) => o === "h" ? [X(a), Z(at), X(b), Z(at)] : [X(at), Z(a), X(at), Z(b)];

  // murs de couloir (là où il n'y a rien derrière)
  Object.entries(stores.wall).forEach(([key, list]) => {
    const [o, at, , ring] = key.split("|");
    merge(list).forEach(([a, b]) => wall(...ends(o, +at, a, b), +ring ? H - UP : 3.0, []));
  });
  // garde-corps des trémies d'escalier (avec les ouvertures d'arrivée)
  const ARRIVALS = [ // [orientation, position, de, à] en px
    ["h", WS.r[1], 30.5, WS.r[2]],                                                  // arrivée de la 2e volée de l'escalier ouest
    ["v", SPHOLE[0], SP.cy - 0.9 / KY, SP.cy + 0.9 / KY],                           // entrée / sortie du colimaçon
  ];
  Object.entries(stores.rail).forEach(([key, list]) => {
    const [o, at] = key.split("|");
    merge(list).forEach(([a, b]) => {
      let parts = [[a, b]];
      ARRIVALS.filter((ar) => ar[0] === o && near(ar[1], +at, 0.6)).forEach(([, , f, t]) => {
        parts = parts.flatMap(([p, q]) => (t <= p || f >= q ? [[p, q]] : [[p, Math.min(q, f)], [Math.max(p, t), q]].filter(([m, n]) => n - m > 0.01)));
      });
      parts.forEach(([p, q]) => railRun(...ends(o, +at, p, q)));
    });
  });

  // ---------------------------------------------------------------------------------------------
  //  Salles : murs, porte bleue, vitres, plaque, mobilier de salle de TD
  // ---------------------------------------------------------------------------------------------
  const roomRuns = ROOMS.map(() => []);
  Object.entries(stores.room).forEach(([key, list]) => {
    const [id, o, at, out, fac] = key.split("|");
    merge(list).forEach(([a, b]) => roomRuns[+id].push({ o, at: +at, a, b, fac: +fac }));
  });

  ROOMS.forEach(([name, x1, y1, x2, y2, side, pos], id) => {
    const isKey = KEY_ROOMS.includes(name);
    const dO = side === "s" || side === "n" ? "h" : "v";
    const dAt = side === "s" ? y2 : side === "n" ? y1 : side === "e" ? x2 : x1;
    const nin = side === "s" ? [0, -1] : side === "n" ? [0, 1] : side === "e" ? [-1, 0] : [1, 0]; // vers l'intérieur de la salle
    const rx1 = X(x1), rx2 = X(x2), rz1 = Z(y1), rz2 = Z(y2);

    roomRuns[id].forEach((run) => {
      const [ax, az, bx, bz] = ends(run.o, run.at, run.a, run.b);
      const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      const top = run.fac ? H - UP : 3.0;
      const hasDoor = run.o === dO && near(run.at, dAt, 0.05) && pos >= run.a && pos <= run.b;
      const ops = [];
      if (hasDoor) {
        const tp = run.o === "h" ? X(pos) - X(run.a) : Z(pos) - Z(run.a);
        ops.push({ t0: tp - 0.55, t1: tp + 0.55, y0: 0, y1: 2.3, kind: "door", open: isKey });
        let want = L >= 7 ? 3 : 2;
        [-1.7, 1.7, -3.2, 3.2, -4.7, 4.7, -6.2, 6.2].forEach((off) => {
          const c = tp + off;
          if (want <= 0 || c - 0.6 < 0.25 || c + 0.6 > L - 0.25) return;
          ops.push({ t0: c - 0.5, t1: c + 0.5, y0: 1.2, y1: 1.95, kind: "win" });
          want--;
        });
        // vantail : charnière à gauche, s'ouvre vers l'intérieur de la salle
        const [cx, cz] = [ax + ux * tp, az + uz * tp];
        const hx = ax + ux * (tp - 0.55), hz = az + uz * (tp - 0.55);
        const closed = -Math.atan2(uz, ux);
        let delta = -Math.atan2(nin[1], nin[0]) - closed;
        delta = Math.atan2(Math.sin(delta), Math.cos(delta));
        doors.push({ x: hx, z: hz, closed, delta, w: 1.06, cx, cz, auto: isKey });
        // plaque au-dessus de la porte, côté couloir
        const rot = (Math.atan2(-nin[0], -nin[1]) * 180) / Math.PI;
        const px = cx - nin[0] * (T / 2 + 0.012), pz = cz - nin[1] * (T / 2 + 0.012);
        box(px, UP + 2.66, pz, 0.95, 0.3, 0.02, "#1d3b63", -Math.atan2(uz, ux));
        plates.push({ label: name, x: cx - nin[0] * (T / 2 + 0.03), y: UP + 2.66, z: cz - nin[1] * (T / 2 + 0.03), rot });
      }
      wall(ax, az, bx, bz, top, ops);
    });

    // sol, plafond, éclairage
    const w = rx2 - rx1, d = rz2 - rz1, cx = (rx1 + rx2) / 2, cz = (rz1 + rz2) / 2;
    slab(cx, cz, w, d, FLOOR_ROOM);
    box(cx, CEIL, cz, w, 0.06, d, "#f2f2ee");
    // repère local : origine au milieu du mur de la porte (côté salle), +z vers le fond de la salle (là où se trouve le tableau)
    const O = side === "s" || side === "n" ? [cx, (side === "s" ? rz2 : rz1) + nin[1] * 0.12] : [(side === "e" ? rx2 : rx1) + nin[0] * 0.12, cz];
    const Wd = side === "s" || side === "n" ? w : d, Dp = (side === "s" || side === "n" ? d : w) - 0.21;
    const a = Math.atan2(nin[0], nin[1]), g0 = local(O[0], O[1], a);
    const g = (t, x, y, ...rest) => g0(t, x, UP + y, ...rest); // tout le mobilier est posé sur le plancher de l'étage
    const loc = (lx, lz) => [O[0] + lx * Math.cos(a) + lz * Math.sin(a), O[1] - lx * Math.sin(a) + lz * Math.cos(a)];
    const rect = (lx1, lz1, lx2, lz2) => { // meuble = 4 segments de collision (salles ouvertes uniquement)
      if (!isKey) return;
      const p = [loc(lx1, lz1), loc(lx2, lz1), loc(lx2, lz2), loc(lx1, lz2)];
      for (let i = 0; i < 4; i++) upperSolids.push([...p[i], ...p[(i + 1) % 4], 0]);
    };
    [0.3, 0.7].forEach((q) => g("b", 0, CEIL - UP - 0.04, Dp * q, 1.2, 0.03, 0.4, "#fffdf5"));
    const nr = Math.max(1, Math.min(isKey ? 5 : 3, Math.floor((Dp - 2.4 - 2.2) / 1.5) + 1));
    let nc = Math.max(2, Math.min(isKey ? 4 : 2, Math.floor((Wd - 0.2) / 2.5)));
    if (nc % 2) nc--; // nombre pair de colonnes : allée centrale en face de la porte
    for (let i = 0; i < nr; i++)
      for (let j = 0; j < nc; j++) {
        const lx = (j - (nc - 1) / 2) * 2.5, lz = 2.2 + 1.5 * i;
        g("b", lx, 0.74, lz, 1.5, 0.04, 0.6, "#d9c29a");
        [-0.68, 0.68].forEach((e) => g("b", lx + e, 0.37, lz, 0.05, 0.74, 0.5, "#6e6e76"));
        [-0.38, 0.38].forEach((e) => { // chaise, dossier côté porte (les élèves regardent le tableau)
          g("b", lx + e, 0.45, lz - 0.62, 0.42, 0.05, 0.42, "#2f5d8a");
          g("b", lx + e, 0.74, lz - 0.83, 0.42, 0.42, 0.05, "#2f5d8a");
          g("b", lx + e, 0.22, lz - 0.62, 0.07, 0.43, 0.07, "#555555");
        });
        rect(lx - 0.8, lz - 1.0, lx + 0.8, lz + 0.35);
      }
    // tableau blanc et bureau de l'enseignant au fond
    const bw = Math.min(3.4, Wd - 1.2);
    g("b", 0, 1.75, Dp - 0.04, bw + 0.1, 1.3, 0.03, "#c9ced6");
    g("b", 0, 1.75, Dp - 0.06, bw, 1.2, 0.03, "#fafafa");
    g("b", 0, 0.74, Dp - 1.3, 1.6, 0.05, 0.7, "#c9ccce");
    [-0.7, 0.7].forEach((e) => g("b", e, 0.37, Dp - 1.3, 0.05, 0.74, 0.6, "#8a8d90"));
    rect(-0.9, Dp - 1.7, 0.9, Dp - 0.9);
  });

  // ---------------------------------------------------------------------------------------------
  //  Couloirs : sol, plafond, éclairage
  // ---------------------------------------------------------------------------------------------
  FLOORS.forEach(([x1, y1, x2, y2]) => {
    const w = X(x2) - X(x1), d = Z(y2) - Z(y1), cx = (X(x1) + X(x2)) / 2, cz = (Z(y1) + Z(y2)) / 2;
    slab(cx, cz, w, d, FLOOR_CORR);
    box(cx, CEIL, cz, w, 0.06, d, "#e4e4e0");
    const along = w >= d, n = Math.max(1, Math.round((along ? w : d) / 5));
    for (let i = 0; i < n; i++) {
      const q = (i + 0.5) / n;
      box(along ? X(x1) + w * q : cx, CEIL - 0.04, along ? cz : Z(y1) + d * q, along ? 1.0 : 0.4, 0.03, along ? 0.4 : 1.0, "#fffdf5");
    }
  });

  // ---------------------------------------------------------------------------------------------
  //  Colimaçon (tour sud-est) : marches, colonne centrale, garde-corps extérieur
  // ---------------------------------------------------------------------------------------------
  {
    const n = 24, dth = (2 * Math.PI) / n, rm = (SP.Ro + SP.Ri) / 2, rise = UP / n;
    cyl(SPX, (UP + 1.0) / 2, SPZ, SP.Ri * 2, UP + 1.0, SP.Ri * 2, "#1f6f78");
    let prev = null;
    for (let i = 0; i < n; i++) {
      const th = -Math.PI + (i + 0.5) * dth, top = (i + 1) * rise;
      box(SPX + rm * Math.cos(th), top - 0.035, SPZ + rm * Math.sin(th), SP.Ro - SP.Ri, 0.07, rm * dth * 1.12, "#bdb4a4", -th);
      box(SPX + (SP.Ri + 0.02) * Math.cos(th), top - 0.0, SPZ + (SP.Ri + 0.02) * Math.sin(th), 0.04, 0.012, 0.04, "#2b2d2e", -th);
      const post = [SPX + (SP.Ro - 0.04) * Math.cos(th), top + 1.0, SPZ + (SP.Ro - 0.04) * Math.sin(th)];
      box(post[0], top + 0.5, post[2], 0.05, 1.0, 0.05, RAIL);
      if (prev) seg3(prev, post, 0.05, RAIL);
      prev = post;
    }
  }

  // ---------------------------------------------------------------------------------------------
  //  Hauteurs praticables et collisions
  // ---------------------------------------------------------------------------------------------
  const GSX = [X(GS.r[0]), X(GS.r[2])], GSZ = [Z(GS.r[1]), Z(GS.r[3])];
  const GSPROF = (() => { // [z, hauteur] du pied (sud) vers le haut (nord), lu dans les marches de hall-b.js
    const steps = HB.boxes.filter((b) => b.c === "#bdb4a4" && near(b.s[1], 0.07, 0.002) && b.p[0] > GSX[0] && b.p[0] < GSX[1] && b.p[2] > GSZ[0] - 0.01 && b.p[2] < GSZ[1] + 0.01)
      .sort((m, n) => n.p[2] - m.p[2]);
    if (steps.length < 5) return [[GSZ[1], 0], [GSZ[0], UP]];
    const pts = [[GSZ[1], 0], ...steps.map((b) => [b.p[2], b.p[1]]), [GSZ[0], UP]];
    return pts.filter((p, i) => i === 0 || p[0] < pts[i - 1][0] - 1e-4);
  })();
  function gsHeight(z) {
    const P = GSPROF;
    if (z >= P[0][0]) return P[0][1];
    for (let i = 0; i < P.length - 1; i++)
      if (z <= P[i][0] && z >= P[i + 1][0]) return P[i][1] + ((P[i + 1][1] - P[i][1]) * (P[i][0] - z)) / (P[i][0] - P[i + 1][0]);
    return P[P.length - 1][1];
  }
  console.info(`[étage] grand escalier : ${GSPROF.length - 2} marches lues, sommet à ${GSPROF[GSPROF.length - 1][1]} m`);
  function onUpper(x, z) {
    const px = PX(x), py = PY(z);
    if (HOLES.some((r) => inR(r, px, py))) return false;
    return RING.some((r) => inRI(r, px, py)) || FLOORS.some((r) => inRI(r, px, py)) || ROOMS.some((r, i) => inRI(rr(i), px, py));
  }
  function heights(x, z) {
    const px = PX(x), py = PY(z);
    if (inRI(WS.r, px, py)) { // escalier ouest : volée 1 (côté ouest) puis palier, volée 2 (côté est)
      const [x1, y1, x2, y2] = WS.r;
      const cx = (X(x1) + X(x2)) / 2, len = Z(y2) - Z(y1), run = len - 1.0, MID = UP / 2;
      const v = Math.max(0, z - Z(y1));
      const h = v > run ? MID : (x - cx) * WS.side < 0 ? (MID * v) / run : MID + (MID * (run - v)) / run;
      return [h];
    }
    if (inRI(GS.r, px, py)) { // grand escalier : la hauteur suit les marches réellement dessinées par hall-b.js
      const h = gsHeight(z);
      return h >= 2.1 ? [0, h] : [h]; // sous la partie haute, on peut passer au rez-de-chaussée
    }
    const dx = x - SPX, dz = z - SPZ, r = Math.hypot(dx, dz);
    if (r < SP.Ro) { // colimaçon : l'angle donne la hauteur (départ à l'ouest, un tour complet)
      if (r < SP.Ri) return [];
      const t = ((((Math.atan2(dz, dx) - Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI);
      return t > 0.92 ? [UP * t, 0] : [UP * t]; // à la couture (ouest) l'entrée du rez et la sortie de l'étage se côtoient
    }
    return onUpper(x, z) ? [0, UP] : [0];
  }
  function floorAt(x, z, y) { // hauteur atteignable depuis y (marche de 35 cm au plus), sinon null
    let best = null;
    for (const h of heights(x, z)) if (Math.abs(h - y) <= 0.35 && (best === null || h > best)) best = h;
    return best;
  }
  function stand(x, z, y) {
    const h = floorAt(x, z, y);
    if (h === null) return null;
    // à l'étage : marge avec le vide et les garde-corps
    if (h > UP - 0.01 && [[R, 0], [-R, 0], [0, R], [0, -R]].some(([a, b]) => floorAt(x + a, z + b, h) === null)) return null;
    return h;
  }
  function push(p, list) {
    for (let pass = 0; pass < 3; pass++)
      for (const [ax, az, bx, bz, t] of list) {
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        const u = l2 ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / l2)) : 0;
        const ex = p.x - ax - dx * u, ez = p.z - az - dz * u, dist = Math.hypot(ex, ez), min = R + t;
        if (dist < min && dist > 1e-6) { p.x += (ex / dist) * (min - dist); p.z += (ez / dist) * (min - dist); }
      }
  }
  // Déplacement de « from » vers « to » en glissant le long des murs ; renvoie aussi la hauteur y
  function collide(from, to) {
    const dx = to.x - from.x, dz = to.z - from.z;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    const p = { x: from.x, z: from.z, y: from.y || 0 };
    for (let i = 0; i < n; i++) {
      const q = { x: p.x + dx / n, z: p.z + dz / n };
      if (p.y < 0.4) push(q, HB.solids);
      else if (p.y > UP - 0.4) push(q, upperSolids);
      for (const [x, z] of [[q.x, q.z], [q.x, p.z], [p.x, q.z]]) {
        const h = stand(x, z, p.y);
        if (h !== null) { p.x = x; p.z = z; p.y = h; break; }
      }
    }
    return p;
  }
  HB.collide = collide;
  HB.sets.upper = prim;
  HB.upper = { UP, ROOMS, KEY_ROOMS, FLOORS, RING, HOLES, heights, onUpper, doors, plates, solids: upperSolids };

  // ---------------------------------------------------------------------------------------------
  //  Composants A-Frame : portes de l'étage, injection de l'étage dans la scène du hall B
  // ---------------------------------------------------------------------------------------------
  if (root.AFRAME) {
    AFRAME.registerComponent("hallb-udoors", {
      init() {
        const knob = new THREE.MeshLambertMaterial({ color: "#d0d0d0" });
        const glass = new THREE.MeshLambertMaterial({ color: "#c4d6d4" });
        const frame = new THREE.MeshLambertMaterial({ color: WOOD });
        const door = new THREE.MeshLambertMaterial({ color: DOOR_COLOR });
        this.items = doors.map((l) => {
          const pivot = new THREE.Group();
          pivot.position.set(l.x, UP, l.z);
          pivot.rotation.y = l.closed;
          const part = (w, h, d, mat, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, 0); pivot.add(m); };
          part(l.w, 2.26, 0.05, door, l.w / 2, 1.15);
          part(0.34, 0.62, 0.06, frame, l.w * 0.55, 1.62);
          part(0.26, 0.52, 0.065, glass, l.w * 0.55, 1.62);
          part(0.05, 0.18, 0.1, knob, l.w - 0.1, 1.05);
          this.el.object3D.add(pivot);
          return { l, pivot, t: 0 };
        });
        this.p = new THREE.Vector3();
      },
      tick(time, dt) {
        const cam = this.el.sceneEl.camera;
        if (!cam) return;
        cam.getWorldPosition(this.p);
        const who = [{ x: this.p.x, y: this.p.y, z: this.p.z }];
        document.querySelectorAll(".avatar").forEach((a) => who.push(a.object3D.position));
        const k = Math.min(1, dt / 180);
        this.items.forEach((it) => {
          if (!it.l.auto) return;
          const near = who.some((p) => Math.hypot(p.x - it.l.cx, p.z - it.l.cz) < 1.8 && Math.abs((p.y || 0) - UP - 1.6) < 1.3);
          it.t += ((near ? 1 : 0) - it.t) * k;
          it.pivot.rotation.y = it.l.closed + it.l.delta * it.t;
        });
      },
    });

    // ajoute l'étage au décor du hall B (aucune modification de app.js nécessaire)
    AFRAME.registerSystem("hallb-etage", {
      init() {
        const sc = this.sceneEl;
        if (sc.dataset.room !== "hall-b") return;
        sc.addEventListener("loaded", () => {
          const geo = document.getElementById("roomgeo");
          if (!geo || geo.querySelector("[hallb-udoors]")) return;
          const mk = (attrs) => { const e = document.createElement("a-entity"); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); geo.appendChild(e); return e; };
          mk({ "hallb-geo": "upper" });
          mk({ "hallb-udoors": "" });
          plates.forEach((p) => mk({
            position: `${p.x} ${p.y} ${p.z}`, rotation: `0 ${p.rot} 0`,
            utext: { value: p.label, width: 0.9, size: 0.17, color: "#ffffff" },
          }));
        });
      },
    });
  }
})(typeof window !== "undefined" ? window : globalThis);
