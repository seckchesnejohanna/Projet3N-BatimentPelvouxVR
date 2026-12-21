// Hall A (rez-de-chaussée d'après la carte v2, étage 1) et amphi AX12.
// Les coordonnées « plan » sont en PIXELS de la carte map_v2_main (haut de la carte = -z).
(function (root) {
  // Échelle réglée pour que la salle AX12 mesure exactement 15 m × 15 m
  const KX = 15 / (533 - 371.5), KY = 15 / (539.7 - 369.7);
  const CX = 281.75, CY = 359;
  const X = (px) => (px - CX) * KX;
  const Z = (py) => (py - CY) * KY;
  const PX = (x) => x / KX + CX, PY = (z) => z / KY + CY;
  const SIZE = [(533 - 30.5) * KX, (695 - 23) * KY];
  const H1 = 3.6, UP = 3.8, H = 7.6, T = 0.18, DOOR_H = 2.4, R = 0.28;
  const TEAL = "#2a9aa6", RAIL = "#12717c", WOOD = "#9a5a26", WHITE = "#eeede8", GREY = "#8b9097";

  const rect = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]];
  const poly = (...p) => [...p, p[0]];
  const ROOMS = [
    rect(30.5, 23, 122.7, 89.5), // AX03
    poly([30.5,89.5],[80.5,89.5],[80.5,133],[93.5,133],[93.5,180],[80,180],[80,218.5],[30.5,218.5]), // AX02
    poly([122.7,23],[305,23],[305,107.5],[291.5,107.5],[291.5,133.5],[312.5,133.5],[312.5,179.5],[201,179.5],[201,128],[142.5,128],[142.5,102.5],[122.7,102.5]), // AX07
    rect(126.5, 128, 163, 180), rect(163, 128, 201, 180), // toilettes
    poly([347,23],[533,23],[533,179],[340.5,179],[340.5,132.5],[360.5,132.5],[360.5,106.5],[347,106.5]), // AX09
    rect(368.5, 179, 533, 311.5),     // AX10
    rect(371.5, 369.7, 533, 539.7),   // AX12 (15 m × 15 m)
    poly([30.5,331],[63,331],[96,370],[30.5,370]), // salle en biais
    rect(30.5, 370, 110.5, 413), rect(30.5, 413, 110.5, 542) /* AX29 */, rect(30.5, 542, 111, 695) /* AX27 */,
    rect(140, 370, 202.5, 413), rect(140, 413, 202.5, 540.5) /* AX28 */,
    rect(140, 540.5, 222.5, 610) /* AX26 */, rect(222.5, 540.5, 304, 609.7) /* AX24 */,
    rect(111, 639, 204.5, 695) /* AX25 */, rect(204.5, 639, 300.5, 695) /* AX23 */,
    rect(341, 539.7, 443, 576), rect(341, 576, 443, 610), rect(343.5, 640, 443, 695), rect(443, 539.7, 533, 695),
  ];
  const WALLS = [...ROOMS,
    [[30.5,218.5],[30.5,331]], [[533,311.5],[533,369.7]],           // façades ouest et est
    [[305,23],[347,23]], [[300.5,695],[343.5,695]],                 // entrées nord et sud
    [[93.5,180],[126.5,180]],                                        // cloison du couloir AX02
    [[202.3,180],[202.3,372]],                                       // cloison hall ouest / atrium
    [[295.5,610],[295.5,639]], [[353.5,610],[353.5,640]],            // portes des couloirs sud
  ];

  const door = (x, y, o, hinge, side, color = TEAL, w = 18) => ({ x, y, o, hinge, side, w, color, kind: "room" });
  const dbl = (x, y, o, w, side, kind) => ({ x, y, o, w, side, kind, color: kind === "inner" ? "#2a9aa6" : GREY, double: true });
  const DOORS = [
    door(110,89.5,"h",1,-1), door(80.3,111,"v",-1,-1), door(142.5,114,"v",-1,-1), door(109,180,"h",1,-1,TEAL),
    door(149.3,180,"h",1,-1,TEAL), door(189,180,"h",1,-1,TEAL),                 // toilettes
    door(291.5,119.5,"v",-1,1), door(230.7,179.5,"h",-1,-1,GREY),               // AX07
    door(360.5,118.5,"v",-1,-1), door(515,179,"h",1,-1),                        // AX09
    door(80,202,"v",1,-1),                                                      // AX02
    door(368.5,204,"v",-1,-1,GREY), door(368.5,285,"v",1,-1,GREY), door(493,311.5,"h",1,-1), // AX10
    door(77,347.5,Math.atan2(39,33),1,-1,"#a5643c"),                                  // salle en biais
    door(110.5,390,"v",-1,-1), door(110.5,440,"v",-1,-1), door(49,542,"h",1,-1), door(111,620,"v",1,-1),
    door(140,392,"v",-1,1), door(140,440,"v",-1,1),
    door(202.5,518,"v",-1,-1,GREY),                                              // porte grise près des micro-ondes
    { ...dbl(248,540.5,"h",18,1,"room"), color: TEAL }, door(183.5,610,"h",1,-1), door(263,609.7,"h",1,-1),
    door(183,639,"h",1,1), door(263,639,"h",1,1),
    door(295.5,621,"v",-1,1), door(353.5,621.5,"v",-1,-1),                       // portes de couloir
    door(341,557.5,"v",-1,1), door(341,588,"v",-1,1), door(379,640,"h",-1,1), door(443,625,"v",-1,-1),
    dbl(202.3,289,"v",40,-1,"inner"), dbl(202.3,333.7,"v",39,-1,"inner"),
    dbl(30.5,250.5,"v",39,-1,"closed"), dbl(30.5,298,"v",39,-1,"closed"),        // entrées ouest (vitrées)
    dbl(326.5,23,"h",40,-1,"closed"), dbl(322.7,695,"h",39.5,1,"closed"),        // entrées nord et sud
  ];

  const LABELS = [ // [texte, x, y, normale x, normale y] : plaque côté couloir
    ["Profs",110,89.5,0,1], ["AX02",80.3,111,1,0], ["AX02",80,202,1,0], ["Toilettes",149.3,180,0,1], ["Toilettes",189,180,0,1],
    ["AX07",142.5,114,-1,0], ["AX07",291.5,119.5,1,0], ["AX07",230.7,179.5,0,1], ["AX09",360.5,118.5,-1,0], ["AX09",515,179,0,1],
    ["AX10",368.5,204,-1,0], ["AX10",368.5,285,-1,0], ["AX10",493,311.5,0,1],
    ["AX29",110.5,440,1,0], ["AX29",49,542,0,1], ["AX27",111,620,1,0], ["AX28",140,440,-1,0], ["AX28",202.5,518,1,0],
    ["AX26",183.5,610,0,1], ["AX24",248,540.5,0,-1], ["AX24",263,609.7,0,1], ["AX25",183,639,0,-1], ["AX23",263,639,0,-1],
  ];

  const TREES = [{ x: 289.5, y: 266.7, r: 24.2, c: ["#6c9a3a", "#86b24a", "#557f2e"], leaf: [0.2, 0.13] },
                 { x: 289.8, y: 364.5, r: 24.2, c: ["#2c4a2a", "#3d6134", "#24401f"], leaf: [0.46, 0.09] }];
  // Escaliers : emprise sur la carte, sens de montée (1 = vers le bas de la carte), côté de la passerelle, mur rejoint
  const STAIRS = [{ r: [148, 192, 183, 230], dir: -1, side: 1, wall: 180, walk: false }, { r: [271, 475, 300, 519], dir: -1, side: -1, wall: 540.5, walk: false }];

  // ---- Géométrie des murs : on découpe les ouvertures des portes ----
  const angleOf = (d) => (d.o === "h" ? 0 : d.o === "v" ? Math.PI / 2 : d.o);
  const ends = (d) => {
    const a = angleOf(d), ux = Math.cos(a), uy = Math.sin(a), h = d.w / 2;
    return [[d.x - ux * h, d.y - uy * h], [d.x + ux * h, d.y + uy * h]];
  };
  function cut(seg, openings) { // renvoie les morceaux du mur restant autour des portes
    const [x1, y1, x2, y2] = seg;
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 0.5) return [];
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const holes = [];
    openings.forEach((d) => {
      const [a, b] = ends(d);
      const off = (p) => Math.abs((p[0] - x1) * uy - (p[1] - y1) * ux);
      if (off(a) > 4 || off(b) > 4) return;
      const t = [a, b].map((p) => (p[0] - x1) * ux + (p[1] - y1) * uy).sort((m, n) => m - n);
      if (t[1] <= 0 || t[0] >= L) return;
      holes.push([Math.max(0, t[0]), Math.min(L, t[1])]);
    });
    holes.sort((a, b) => a[0] - b[0]);
    const out = [];
    let s = 0;
    const piece = (a, b) => { if (b - a > 0.5) out.push([x1 + ux * a, y1 + uy * a, x1 + ux * b, y1 + uy * b]); };
    holes.forEach(([a, b]) => { piece(s, a); s = Math.max(s, b); });
    piece(s, L);
    return out;
  }
  const wallPieces = [];
  WALLS.forEach((poly) => {
    for (let i = 0; i < poly.length - 1; i++) wallPieces.push(...cut([...poly[i], ...poly[i + 1]], DOORS));
  });

  // ---- Primitives à dessiner (en mètres) : boîtes, cylindres, sphères ----
  function builder(list) {
    const add = (t, x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) => list.push({ t, p: [x, y, z], s: [w, h, d], c, r: [rx, ry, rz] });
    const box = (...a) => add("b", ...a);
    const cyl = (...a) => add("c", ...a);
    const sph = (...a) => add("s", ...a);
    // groupe posé au sol, orienté : renvoie une fonction boîte en coordonnées locales
    const local = (ox, oz, a) => (t, x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) =>
      add(t, ox + x * Math.cos(a) + z * Math.sin(a), y, oz - x * Math.sin(a) + z * Math.cos(a), w, h, d, c, ry + a, rx, rz);
    return { box, cyl, sph, local };
  }
  const hall = [];
  const leaves = [];
  const { box, cyl, sph, local } = builder(hall);
  const along = (x1, y1, x2, y2, y, h, t, c, extra = 0) => {
    const ax = X(x1), az = Z(y1), bx = X(x2), bz = Z(y2);
    box((ax + bx) / 2, y, (az + bz) / 2, Math.hypot(bx - ax, bz - az) + extra, h, t, c, -Math.atan2(bz - az, bx - ax));
  };

  // ---- Murs du rez-de-chaussée ----
  const seeThrough = ([x1, y1, x2, y2]) => Math.abs(x1 - 202.3) < 0.5 && Math.abs(x2 - 202.3) < 0.5 && Math.max(y1, y2) <= 373;
  wallPieces.forEach((s) => {
    if (seeThrough(s)) { // muret + bandeau haut seulement
      along(...s, 0.475, 0.95, T, WHITE, T * 0.9);
      along(...s, (3.1 + H1) / 2, H1 - 3.1, T, WHITE, T * 0.9);
    } else along(...s, H1 / 2, H1, T, WHITE, T * 0.9);
    along(...s, 0.05, 0.1, T + 0.04, "#8a5a50", T * 0.9);
  });
  DOORS.forEach((d) => { // cadre bois + imposte turquoise
    const [a, b] = ends(d);
    along(...a, ...b, (H1 + DOOR_H) / 2, H1 - DOOR_H, T, WHITE);
    along(...a, ...b, (3.05 + DOOR_H) / 2, 3.05 - DOOR_H, T + 0.03, d.color);
    [DOOR_H, 3.08].forEach((y) => along(...a, ...b, y, 0.09, T + 0.07, WOOD, 0.09));
    [a, b].forEach((p) => box(X(p[0]), 3.1 / 2, Z(p[1]), 0.09, 3.1, T + 0.07, WOOD, -Math.atan2((b[1] - a[1]) * KY, (b[0] - a[0]) * KX)));
  });

  // Cloisons vitrées à cadre bois (atrium et hall ouest, comme sur les photos)
  const GLAZED = [
    [202.3,179.5,312.5,179.5], [340.5,179,368.5,179], [368.5,179,368.5,311.5], [368.5,311.5,533,311.5],
    [371.5,369.7,533,369.7], [371.5,369.7,371.5,539.7], [341,539.7,371.5,539.7], [222.5,540.5,304,540.5], [202.5,540.5,222.5,540.5],
    [202.5,370,202.5,540.5], [202.3,180,202.3,372], [140,370,202.5,370], [30.5,370,96,370], [30.5,180,93.5,180], [30.5,331,63,331], [63,331,96,370],
  ];
  GLAZED.forEach((g) => cut(g, DOORS).forEach((s) => {
    const ax = X(s[0]), az = Z(s[1]), bx = X(s[2]), bz = Z(s[3]), L = Math.hypot(bx - ax, bz - az);
    if (L < 0.5) return;
    if (seeThrough(s)) along(...s, 2.025, 2.15, 0.03, "#cfe6ea38"); // vitre transparente
    else along(...s, 2.025, 2.15, T + 0.02, "#9fb0aa");
    [0.95, 2.3, 3.1].forEach((y) => along(...s, y, 0.09, T + 0.08, WOOD));
    const n = Math.max(1, Math.round(L / 1.35)), ry = -Math.atan2(bz - az, bx - ax);
    for (let i = 0; i <= n; i++) box(ax + ((bx - ax) * i) / n, 2.025, az + ((bz - az) * i) / n, 0.09, 2.2, T + 0.08, WOOD, ry);
  }));

  // Plafonds bas des salles et couloirs (l'atrium et le hall ouest restent ouverts sur 2 niveaux)
  [[30.5,23,533,179.5], [368.5,179.5,533,369.7], [371.5,369.7,533,540], [30.5,370,202.5,695], [202.5,540,533,695]].forEach(([x1, y1, x2, y2]) =>
    box((X(x1) + X(x2)) / 2, H1 + 0.04, (Z(y1) + Z(y2)) / 2, X(x2) - X(x1), 0.08, Z(y2) - Z(y1), "#f2f2ee"));
  // hall ouest : faux plafond à dalles et spots, ouvert au-dessus de l'escalier
  const WH = H1 + 0.04;
  [[30.5, 180, 146, 370], [185, 180, 202.3, 370], [146, 234, 185, 370]].forEach(([x1, y1, x2, y2]) => {
    box((X(x1) + X(x2)) / 2, WH, (Z(y1) + Z(y2)) / 2, X(x2) - X(x1), 0.08, Z(y2) - Z(y1), "#e4e4e0");
    for (let x = X(x1) + 1.2; x < X(x2); x += 1.2) box(x, WH - 0.045, (Z(y1) + Z(y2)) / 2, 0.02, 0.01, Z(y2) - Z(y1), "#c4c4c0");
    for (let z = Z(y1) + 1.2; z < Z(y2); z += 1.2) box((X(x1) + X(x2)) / 2, WH - 0.045, z, X(x2) - X(x1), 0.01, 0.02, "#c4c4c0");
  });
  for (const px of [48, 80, 112, 138]) for (const py of [200, 245, 290, 340]) cyl(X(px), WH - 0.06, Z(py), 0.35, 0.03, 0.35, "#ffffff");
  // poutres blanches sous la verrière de l'atrium
  for (let py = 195; py <= 530; py += 55) box((X(202.3) + X(370)) / 2, H - 0.3, Z(py), X(370) - X(202.3), 0.45, 0.35, "#e8e8e3");
  // =====================================================================
  //  Étage 1 : coursive, couloirs et bureaux (plan « Bât. A, étage 1 »)
  // =====================================================================
  // Le plan de l'étage est recalé sur la carte du rez-de-chaussée : murs de la coursive à l'aplomb de l'atrium
  const interp = (pts) => (v) => {
    let i = 1;
    while (i < pts.length - 1 && v > pts[i][0]) i++;
    const [a, b] = pts[i - 1], [c, d] = pts[i];
    return b + ((v - a) * (d - b)) / (c - a);
  };
  const MU = interp([[38, 30.5], [170, 144], [198, 200], [237, 228], [426, 362], [452, 378], [620, 533]]);
  const MV = interp([[55, 23], [205, 179.5], [622, 540], [790, 695]]);
  const area = (u1, v1, u2, v2) => [MU(u1), MV(v1), MU(u2), MV(v2)];

  const FLOORS = [
    // coursive autour du vide
    area(170,205,452,228), area(426,205,452,622), area(170,598,452,622), area(170,380,198,622), area(170,228,237,380),
    // couloirs nord
    area(83,127,365,150), area(83,127,104,372), area(83,345,170,365), area(279,150,309,205),
    area(417,128,548,152), area(417,150,450,205),
    // couloirs est
    area(452,308,548,330), area(452,388,618,412), area(452,477,548,500),
    // couloirs sud
    area(424,622,452,710), area(424,688,522,710), area(288,622,333,715), area(248,692,368,715),
    area(172,622,200,717), area(95,680,200,717),
    // couloir des bureaux 103-106 / 137-140
    area(86,440,106,565), area(104,490,170,512),
  ];
  FLOORS.forEach((r) => { // largeur mini 2,3 m
    const w = (r[2] - r[0]) * KX, d = (r[3] - r[1]) * KY;
    if (w < 2.3) { const g = (2.3 - w) / KX / 2; r[0] -= g; r[2] += g; }
    if (d < 2.3) { const g = (2.3 - d) / KY / 2; r[1] -= g; r[3] += g; }
  });
  const northStair = STAIRS[0].r; // trémie de l'escalier près d'AX142
  const southStair = STAIRS[1].r;
  const BRIDGE = [];
  const inside = ([x1, y1, x2, y2], x, y) => x > x1 && x < x2 && y > y1 && y < y2;
  const VOID = [MU(198), MV(228), MU(426), MV(598)];

  // Grille formée par tous les bords : chaque case est pleine (sol), vide ou trémie
  const uniq = (a) => [...new Set(a.map((v) => Math.round(v * 100) / 100))].sort((m, n) => m - n);
  const all = [...FLOORS, northStair, southStair, VOID];
  const gx = uniq([...all.flatMap((r) => [r[0], r[2]]), (northStair[0] + northStair[2]) / 2, (southStair[0] + southStair[2]) / 2]), gy = uniq(all.flatMap((r) => [r[1], r[3]]));
  const kind = (x, y) => {
    if (inside(northStair, x, y) || inside(southStair, x, y)) return "hole";
    if (FLOORS.some((r) => inside(r, x, y))) return "floor";
    if (BRIDGE.some((r) => inside(r, x, y))) return "bridge";
    if (inside(VOID, x, y) || (x > MU(237) && x < MU(426) && y > MV(228) && y < MV(598))) return "hole";
    return "wall";
  };
  function onUpper(x, z) {
    const k = kind(PX(x), PY(z));
    return k === "floor" || k === "bridge";
  }
  const cells = [];
  const edges = {}; // bords fusionnés : clé "o|position|côté|type"
  for (let i = 0; i < gx.length - 1; i++)
    for (let j = 0; j < gy.length - 1; j++) {
      const mx = (gx[i] + gx[i + 1]) / 2, my = (gy[j] + gy[j + 1]) / 2;
      if (kind(mx, my) !== "floor") continue;
      cells.push([gx[i], gy[j], gx[i + 1], gy[j + 1]]);
      [["v", gx[i], gy[j], gy[j + 1], -1, gx[i] - 0.05, my], ["v", gx[i + 1], gy[j], gy[j + 1], 1, gx[i + 1] + 0.05, my],
       ["h", gy[j], gx[i], gx[i + 1], -1, mx, gy[j] - 0.05], ["h", gy[j + 1], gx[i], gx[i + 1], 1, mx, gy[j + 1] + 0.05]]
        .forEach(([o, at, a, b, out, ox, oy]) => {
          const k = kind(ox, oy);
          if (k === "floor" || k === "bridge") return;
          // l'arrivée de l'escalier nord (moitié est, côté sud) reste ouverte
          const arrive = o === "h" && (
            (Math.abs(at - northStair[3]) < 0.1 && ox > (northStair[0] + northStair[2]) / 2 && ox < northStair[2]) ||
            (Math.abs(at - southStair[3]) < 0.1 && ox < (southStair[0] + southStair[2]) / 2 && ox > southStair[0]));
          if (arrive) return;
          const key = [o, at, out, k].join("|");
          (edges[key] || (edges[key] = [])).push([a, b]);
        });
    }
  const walls = [], rails = [];
  Object.entries(edges).forEach(([key, list]) => {
    const [o, at, out, k] = key.split("|");
    list.sort((m, n) => m[0] - n[0]);
    const merged = [list[0].slice()];
    list.slice(1).forEach(([a, b]) => {
      const last = merged[merged.length - 1];
      if (a - last[1] < 0.1) last[1] = b; else merged.push([a, b]);
    });
    merged.forEach(([a, b]) => (k === "wall" ? walls : rails).push({ o, at: +at, a, b, out: +out }));
  });

  // Dalles : sous-face blanche + sol vert
  cells.forEach(([x1, y1, x2, y2]) => {
    const w = X(x2) - X(x1), d = Z(y2) - Z(y1), cx = (X(x1) + X(x2)) / 2, cz = (Z(y1) + Z(y2)) / 2;
    box(cx, UP - 0.11, cz, w, 0.18, d, WHITE);
    box(cx, UP - 0.01, cz, w, 0.02, d, "#2f7f74");
    if (!(x2 > MU(170) && x1 < MU(452) && y2 > MV(205) && y1 < MV(622))) box(cx, UP + 3.0, cz, w, 0.06, d, "#e4e4e0"); // faux plafond des couloirs
  });

  // Élément posé contre un bord : u = position le long du bord (carte), off = décalage vers l'intérieur (m)
  const onEdge = (e, u, y, off, w, h, d, c, rz = 0) => {
    if (e.o === "h") box(X(u), y, Z(e.at) - e.out * off, w, h, d, c, 0, 0, rz);
    else box(X(e.at) - e.out * off, y, Z(u), w, h, d, c, Math.PI / 2, 0, rz);
  };
  const scale = (e) => (e.o === "h" ? KX : KY);

  // ---- Portes des bureaux : [u, v, orientation du mur sur le plan, plaque] ----
  const OFFICES = [
    [90,127,"h","AX113"], [113,127,"h","AX114"], [209,127,"h","AX115"], [283,127,"h","AX116"], [309,127,"h","AX117"], [365,140,"v","AX118"],
    [455,128,"h","AX119"], [478,128,"h","AX120"], [531,128,"h","AX120 bis"], [548,140,"v","AX121"],
    [83,158,"v","AX112"], [83,186,"v","AX111"], [83,263,"v","AX110"], [104,263,"v","AX142 bis"], [83,288,"v","AX109"], [83,338,"v","AX108"],
    [93,365,"h","AX107"], [117,345,"h","AX142"], [127,365,"h",""], [170,215,"v","AX146"],
    [279,162,"v","AX146 bis"], [309,162,"v","AX147"], [417,192,"v","AX147 bis"], [450,195,"v","AX148-149"],
    [452,250,"v","AX150"], [452,277,"v","AX151"], [548,319,"v","AX122-123"], [452,365,"v","AX152"], [452,453,"v","AX155"],
    [548,489,"v","AX124-125"], [452,537,"v","AX156"], [452,567,"v","AX157"],
    [96,440,"h","AX106"], [86,492,"v","AX105"], [86,515,"v","AX104"], [96,565,"h","AX103"],
    [122,490,"h","AX139"], [118,512,"h","AX138"],
    [95,690,"v","AX101"], [131,717,"h","AX135"], [155,717,"h","AX134"], [178,717,"h",""], [172,617,"v","AX136"], [106,458,"v","AX140"], [106,550,"v","AX137"], [200,640,"v","AX161 bis"],
    [248,702,"v","AX132"], [295,715,"h","AX131"], [322,715,"h","AX130"], [288,680,"v","AX161"], [333,675,"v","AX160"], [368,702,"v","AX129"],
    [424,640,"v","AX160 bis"], [452,632,"v","Toilettes"], [470,710,"h","AX128"], [496,710,"h","AX127"], [522,698,"v","AX126"],
  ];
  const DW = 1.0; // largeur d'une porte de bureau (m)
  const plates = [];
  const used = []; // portes placées, pour ne pas mettre de fenêtre derrière
  OFFICES.forEach(([u, v, o, label]) => {
    const px = MU(u), py = MV(v), t = o === "h" ? px : py, at = o === "h" ? py : px;
    let best = null, dist = 1e9;
    walls.forEach((e) => {
      if (e.o !== o || (e.b - e.a) * scale(e) < DW) return;
      const d = Math.hypot((e.at - at) * (o === "h" ? KY : KX), Math.max(0, e.a - t, t - e.b) * scale(e));
      if (d < dist) { dist = d; best = e; }
    });
    const half = DW / 2 / scale(best) + 0.5;
    const c = Math.max(best.a + half, Math.min(best.b - half, t));
    used.push({ e: best, c });
    onEdge(best, c, UP + 1.2, 0.09, DW + 0.14, 2.4, 0.05, RAIL);
    onEdge(best, c, UP + 1.15, 0.12, DW, 2.3, 0.04, TEAL);
    onEdge(best, c + (0.32 / scale(best)), UP + 1.05, 0.16, 0.18, 0.05, 0.05, "#1b1b1b");
    if (label) {
      const x = best.o === "h" ? X(c) : X(best.at) - best.out * 0.16, z = best.o === "h" ? Z(best.at) - best.out * 0.16 : Z(c);
      const rot = best.o === "h" ? (best.out < 0 ? 0 : 180) : best.out < 0 ? 90 : -90;
      plates.push({ label, p: [x, UP + 1.75, z], rot });
    }
  });

  const px0 = MU(288) - 30, py0 = MV(622);
  let we = null, dd = 1e9;
  walls.forEach((e) => { if (e.o === "h" && e.out > 0 && px0 > e.a && px0 < e.b && Math.abs(e.at - py0) < dd) { dd = Math.abs(e.at - py0); we = e; } });
  used.push({ e: we, c: px0 });
  // ---- Murs de l'étage, fenêtres à cadre bois et hublots (photos) ----
  const upperSolids = [];
  walls.forEach((e) => {
    const k = scale(e), len = (e.b - e.a) * k, mid = (e.a + e.b) / 2;
    onEdge(e, mid, (UP + H) / 2, -0.06, len + 0.1, H - UP, 0.12, WHITE);
    onEdge(e, mid, UP + 0.07, 0.02, len, 0.14, 0.03, RAIL);
    const gallery = (e.o === "h" && (Math.abs(e.at - MV(205)) < 1 || Math.abs(e.at - MV(622)) < 1)) ||
                    (e.o === "v" && (Math.abs(e.at - MU(452)) < 1 || Math.abs(e.at - MU(170)) < 1));
    if (!gallery) return;
    const n = Math.floor(len / 1.5);
    for (let i = 0; i < n; i++) {
      const c = e.a + ((i + 0.5) * (e.b - e.a)) / n;
      if (used.some((d) => d.e === e && Math.abs(d.c - c) * k < 1.2)) continue;
      onEdge(e, c, UP + 1.75, 0.02, 1.25, 1.5, 0.04, WOOD);
      onEdge(e, c, UP + 1.75, 0.045, 1.09, 1.34, 0.02, "#2f3a40");
      onEdge(e, c, UP + 1.4, 0.055, 1.09, 0.62, 0.01, "#b9c4c4");
      if (i % 2 === 0) sph(e.o === "h" ? X(c) : X(e.at) - e.out * 0.1, UP + 2.8, e.o === "h" ? Z(e.at) - e.out * 0.1 : Z(c), 0.28, 0.28, 0.28, "#e9ebe8");
    }
  });

  // ---- Garde-corps bleu canard à tôle perforée et losanges ----
  rails.forEach((e) => {
    const k = scale(e), len = (e.b - e.a) * k, mid = (e.a + e.b) / 2;
    [1.05, 0.8, 0.55].forEach((h) => onEdge(e, mid, UP + h, 0.04, len, 0.05, 0.05, RAIL));
    onEdge(e, mid, UP + 0.3, 0.04, len, 0.46, 0.015, "#12717c99");
    const n = Math.max(1, Math.round(len / 1.3));
    for (let i = 0; i <= n; i++) {
      const c = e.a + ((e.b - e.a) * i) / n;
      onEdge(e, c, UP + 0.45, 0.02, 0.06, 1.2, 0.06, RAIL);
      onEdge(e, c, UP - 0.28, 0.0, 0.14, 0.14, 0.04, RAIL, Math.PI / 4);
    }
  });

  // ---- Piliers crépis ----
  [[210,222], [432,222], [192,418], [432,416], [192,603], [432,603]].forEach(([u, v]) => {
    const x = X(MU(u)), z = Z(MV(v));
    box(x, (UP + H) / 2, z, 0.4, H - UP, 0.4, "#cfc6b4");
    upperSolids.push([x, z, x, z, 0.1]);
  });

  // ---- Portes coupe-feu à deux vantaux (s'ouvrent à l'approche) : [u, v, orientation] ----
  const upper = { plates, boards: [], doors: [] };
  [[93,236,"h"], [293,198,"h"], [434,157,"h"], [463,320,"v"], [466,400,"v"], [463,489,"v"], [160,501,"v"], [186,647,"h"], [310,636,"h"], [439,672,"h"], [160,355,"v"]]
    .forEach(([u, v, o]) => {
      const px = MU(u), py = MV(v);
      // largeur du couloir à cet endroit
      let a = o === "h" ? px : py, b = a;
      const free = (t) => (o === "h" ? kind(t, py) : kind(px, t)) === "floor";
      while (free(a - 0.5)) a -= 0.5;
      while (free(b + 0.5)) b += 0.5;
      const k = o === "h" ? KX : KY, width = (b - a + 0.5) * k, mid = (a + b) / 2, w = Math.min(width, 1.7);
      const pt = (t) => (o === "h" ? [X(t), Z(py)] : [X(px), Z(t)]);
      const piece = (t1, t2, y, h, c) => {
        const [x1, z1] = pt(t1), [x2, z2] = pt(t2);
        box((x1 + x2) / 2, y, (z1 + z2) / 2, Math.hypot(x2 - x1, z2 - z1), h, 0.14, c, o === "h" ? 0 : Math.PI / 2);
      };
      const l = mid - w / 2 / k, r = mid + w / 2 / k;
      if (width - w > 0.1) [[a, l], [r, b]].forEach(([t1, t2]) => {
        piece(t1, t2, UP + 1.5, 3.0, WHITE);
        upperSolids.push([...pt(t1), ...pt(t2), 0.07]);
      });
      piece(l, r, UP + 2.7, 0.6, WHITE);
      piece(l, r, UP + 2.44, 0.08, RAIL);
      const [cx, cz] = pt(mid);
      upper.doors.push({ u, v, p: [cx, cz], o, w });
      [[l, 1], [r, -1]].forEach(([from, s]) => {
        const [x, z] = pt(from);
        const closed = o === "h" ? (s > 0 ? 0 : Math.PI) : s > 0 ? -Math.PI / 2 : Math.PI / 2;
        leaves.push({ x, y: UP, z, closed, delta: s * 1.45, w: w / 2 - 0.03, color: TEAL, cx, cz, px: -1, py: -1, auto: true });
      });
    });

  // ---- Panneaux indicateurs (texte recopié des photos), sur le battant droit des portes, taille réelle ----
  const BOARDS = [
    { door: [310, 636, "h"], land: false, rows: [["AX129", "Yasmina SADI"], ["AX130", "Yu CONG"], ["AX131", "Grégory TURBELIN", "Jean-Luc COMBE"], ["AX132", "Dalil ICHALAL"], ["AX160", "Laredj BENCHIKH"], ["AX161", "Gaëtan HELLO"]], note: "MERCI\nDE NE PAS DERANGER\nLES ENSEIGNANTS\nNON CONCERNES PAR\nVOTRE QUESTION" },
    { door: [160, 501, "v"], land: false, plate: ["BUREAUX", "103 à 106", "137 à 140"], rows: [["AX104", "Madiha BOUAFIA", "Claire VASILJEVIC"], ["AX105", "Lotfi BEJI", "Naoufel AZOUZ"], ["AX106", "Christophe MONTAGNE"], ["AX137", "Fabien BONARDI"], ["AX138", "Imen KACHOURI"], ["AX139", "Noëmi LANCIOTTI", "Ant Ton Kasser HELLOU"], ["AX140", "Samir OTMANE"]] },
    { door: [293, 198, "h"], land: true, plate: ["Secrétariat IUP", "BUREAUX", "107 à 118", "141 à 147"], rows: [["Ax107", "Guillaume LOUP"], ["Ax108", "Gérard PORCHER"], ["Ax109", "Naïma AITOUFROUKH-MAMMAR"], ["Ax110", "Vincent LORET"], ["Ax111", "Jean-Yves DIDIER"], ["Ax112", "Aurélie MARVOYER"], ["Ax113", "Christine RENAUD"], ["Ax114", "Sabine SEGALA"], ["Ax115", "Samer ALFAYAD"], ["Ax116", "Zhi-Qiang FENG"], ["Ax117", "Maëva SAGUETON"], ["Ax118", "Jean LERBET", "Saïd MAMMAR"], ["Ax142", "Hang SU"], ["Ax146", "Jean-Michel CROS"]] },
    { door: [186, 647, "h"], land: false, plate: ["BUREAUX", "101 à 102", "134 à 136"], rows: [["AX101", "Salle des conseils"], ["AX134", "Sophie GAUFRETEAU"], ["AX135", "Elisabeth CONNESSONS", "Nicolas SEGUY"]] },
    { door: [463, 489, "v"], land: false, plate: ["BUREAUX", "124 à 125"], rows: [["AX124", "Doctorants LMEE"], ["AX125", "Amer CHPOUN", "Mohamed SELLAM", "Thien-Phu LE"]] },
  ];
  BOARDS.forEach((b) => {
    const [u, v, o] = b.door;
    const d = upper.doors.find((q) => q.u === u && q.v === v);
    if (!d) return;
    const [x, z] = d.p;
    // battant droit vu de chaque côté : décalage de 0,3 m le long de la porte
    [-1, 1].forEach((s) => {
      const off = 0.3 * s;
      const p = o === "h" ? [x - off, UP + 1.45, z + s * 0.075] : [x + s * 0.075, UP + 1.45, z + off];
      upper.boards.push({ ...b, door: d.p, p, rot: o === "h" ? (s > 0 ? 0 : 180) : s * 90 });
    });
  });
  // panneau d'orientation + plan d'évacuation : fenêtre à cadre bois, à gauche de la porte AX129-161
  upper.boards.push({ kind: "window", p: [X(px0), UP + 1.4, Z(we.at) - 0.12], rot: 180 });
  // ---- Arbres : jardinière en briques, terre, tuyau d'arrosage, bornes, tronc ramifié ----
  TREES.forEach((t) => {
    const x = X(t.x), z = Z(t.y), r = t.r * (KX + KY) / 2, n = 38;
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < n; i++) {
        const a = ((i + (row % 2) / 2) / n) * Math.PI * 2;
        box(x + Math.cos(a) * (r - 0.17), 0.09 + row * 0.17, z + Math.sin(a) * (r - 0.17), 0.34, 0.16, (2 * Math.PI * r) / n - 0.04, ["#7d5c52", "#8f6b5d", "#6f5148"][(i + row) % 3], -a);
      }
    cyl(x, 0.2, z, 2 * (r - 0.3), 0.4, 2 * (r - 0.3), "#3f3128");
    [0.55, 0.95, 1.35].forEach((q) => {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        box(x + Math.cos(a) * q, 0.415, z + Math.sin(a) * q, 0.025, 0.025, (2 * Math.PI * q) / 24, "#1d1712", -a);
      }
    });
    [[-0.6, 0.45], [0.6, -0.45]].forEach(([dx, dz]) => cyl(x + dx * r, 0.7, z + dz * r, 0.2, 0.62, 0.2, "#e6e3da"));
    // branche : cylindre entre deux points
    const branch = (p, q, w) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], len = Math.hypot(dx, dy, dz);
      cyl((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, w, len, w, "#8a5f41", Math.atan2(dx, dz), Math.acos(dy / len));
    };
    const fork = [x + 0.1, 2.0, z];
    branch([x, 0.35, z], fork, 0.3);
    [[-1.5, 4.2, 0.4], [1.3, 4.4, -0.7], [0.2, 4.9, 1.2], [0.5, 5.3, -0.2]].forEach(([dx, y, dz]) => {
      const mid = [x + dx * 0.5, (2 + y) / 2 + 0.2, z + dz * 0.5];
      branch(fork, mid, 0.17);
      branch(mid, [x + dx, y, z + dz], 0.1);
    });
    let seed = Math.round(t.y * 10);
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) {
      const a = rnd() * Math.PI * 2, u = rnd() * 2 - 1, k = 0.4 + 0.6 * Math.cbrt(rnd()), q = Math.sqrt(1 - u * u);
      box(x + Math.cos(a) * q * k * 2.5, 4.9 + u * k * 1.8, z + Math.sin(a) * q * k * 2.5,
        t.leaf[0], 0.012, t.leaf[1], t.c[i % 3], rnd() * 6.28, rnd() - 0.5, rnd() * 1.6 - 0.8);
    }
  });

  // ---- Escaliers : volée pleine, palier, seconde volée à marches ajourées, passerelle vers la coursive ----
  STAIRS.forEach(({ r: [x1, y1, x2, y2], dir, side, wall, walk }) => {
    const cx = (X(x1) + X(x2)) / 2, cz = (Z(y1) + Z(y2)) / 2, w = X(x2) - X(x1), len = Z(y2) - Z(y1);
    const half = w / 2, fw = half - 0.12, land = 1.0, run = len - land, n = 11, step = run / n, MID = 1.9, rise = MID / n;
    const at = (v) => cz + dir * (v - len / 2); // v : distance depuis le pied
    const x1c = cx - (side * half) / 2, x2c = cx + (side * half) / 2; // volée 1, volée 2
    const slope = Math.atan2(MID, run), L = Math.hypot(run, MID);
    for (let i = 0; i < n; i++) {
      box(x1c, (i + 1) * rise, at((i + 0.5) * step), fw, 0.07, step * 1.05, "#bdb4a4");
      box(x2c, MID + (i + 1) * rise, at(run - (i + 0.5) * step), fw, 0.07, step * 0.85, "#bdb4a4");
      box(x1c, (i + 1) * rise + 0.04, at(i * step + 0.07), fw, 0.012, 0.05, "#2b2d2e");
      box(x2c, MID + (i + 1) * rise + 0.04, at(run - i * step - 0.07), fw, 0.012, 0.05, "#2b2d2e");
    }
    [-1, 1].forEach((e) => { // limons blancs et garde-corps
      [[x1c, 0, dir], [x2c, MID, -dir]].forEach(([fx, y0, d]) => {
        const sx = fx + (e * fw) / 2;
        box(sx, y0 + MID / 2 - 0.08, at(run / 2), 0.1, 0.3, L, WHITE, 0, -d * slope);
        [1.0, 0.7, 0.4].forEach((h) => box(sx, y0 + MID / 2 + h, at(run / 2), 0.05, 0.05, L, RAIL, 0, -d * slope));
        for (let i = 0; i <= 4; i++) {
          const q = i / 4, yy = y0 + (d === dir ? q : 1 - q) * MID;
          box(sx, yy + 0.5, at(q * run), 0.055, 1.05, 0.055, RAIL);
        }
      });
    });
    box(cx, MID - 0.1, at(run + land / 2), w, 0.24, land, WHITE);
    box(cx, MID / 2, at(run + land / 2), 0.3, MID, 0.3, WHITE);
    // plate-forme haute (côté pied) et passerelle jusqu'à la coursive
    const topV = -0.55;
    box(cx, UP - 0.17, at(topV), w, 0.32, 1.1, WHITE);
    if (!walk) { box(x2c, UP / 2, at(-0.55), 0.22, UP, 0.22, WHITE); return; }
    const toWall = Math.abs(Z(wall) - at(0)) - 1.2, bx = cx + side * (half + 0.55);
    box(bx, UP - 0.175, at((toWall - 1.1) / 2), 1.1, 0.32, toWall + 1.1, WHITE);
    [UP + 1.05, UP + 0.65, UP + 0.25].forEach((y) => {
      box(bx + side * 0.52, y, at((toWall - 1.1) / 2), 0.05, 0.05, toWall + 1.1, RAIL);
      box(cx + side * 0.55, y, at(-1.07), w + 1.1, 0.05, 0.05, RAIL);
    });
    for (let v = -1.07; v <= toWall; v += 1.1) box(bx + side * 0.52, UP + 0.5, at(v), 0.055, 1.1, 0.055, RAIL);
    [-half, 0, half, half + 1.07].forEach((dx) => box(cx + side * dx, UP + 0.5, at(-1.07), 0.055, 1.1, 0.055, RAIL));
    box(x2c, UP / 2, at(-0.55), 0.22, UP, 0.22, WHITE);
  });

  box(X(165), 2.75, Z(180) + 0.12, 1.5, 1.2, 0.04, "#a9702f"); // liège au fond de la cage d'escalier

  // ---- Mobilier d'après les photos ([x, y] carte, rotation en degrés) ----
  const furniture = []; // emprises pour les collisions : [x px, y px, largeur m, profondeur m]
  const item = (px, py, deg, w, d, draw) => {
    draw(local(X(px), Z(py), (deg * Math.PI) / 180));
    const swap = Math.abs(deg % 180) === 90;
    furniture.push([px, py, swap ? d : w, swap ? w : d]);
  };
  const chair = (g, x, z, face) => {
    g("b", x, 0.46, z, 0.46, 0.06, 0.46, "#2b2a29");
    g("b", x, 0.76, z + 0.22 * face, 0.46, 0.56, 0.06, "#2b2a29");
    [-0.19, 0.19].forEach((dx) => [-0.19, 0.19].forEach((dz) => g("c", x + dx, 0.22, z + dz, 0.035, 0.44, 0.035, "#a9abad")));
  };
  const tableSet = (g) => { // table, 2 chaises noires côté salle, banc blanc côté mur (-z)
    g("b", 0, 0.74, 0, 1.5, 0.05, 0.8, "#d9c29a");
    [-0.66, 0.66].forEach((x) => g("b", x, 0.36, 0, 0.06, 0.72, 0.6, "#e8e8e6"));
    [-0.38, 0.38].forEach((x) => chair(g, x, 0.62, 1));
    [0.45, 0.78, 0.92].forEach((y, i) => g("b", 0, y, i ? -0.82 : -0.65, 1.5, i ? 0.09 : 0.05, i ? 0.04 : 0.38, "#f2f2f0"));
    [-0.7, 0.7].forEach((x) => g("b", x, 0.47, -0.8, 0.05, 0.94, 0.05, "#f2f2f0"));
  };
  // côté ouest (cloison vitrée) et côté est
  item(212, 205, 90, 1.7, 1.8, tableSet);
  item(212, 244, 90, 1.7, 1.8, tableSet);
  item(358, 232, -90, 1.7, 1.8, tableSet);
  item(358, 262, -90, 1.7, 1.8, tableSet);
  item(228, 503, 90, 1.7, 1.8, tableSet);
  // distributeurs : contre le mur est (AX12), entre ses deux portes, tournés vers l'ouest
  const vendingMachine = (g) => {
    g("b", 0, 0.98, 0, 1.05, 1.96, 0.8, "#2c3036");
    g("b", -0.13, 1.18, 0.41, 0.62, 1.3, 0.02, "#e9f2f4");
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++)
      g("c", -0.37 + j * 0.12, 0.68 + i * 0.25, 0.43, 0.07, 0.16, 0.07, ["#c8372d", "#2d6fb0", "#e3a72f", "#3a8c4a", "#7a4a8a"][(i + j) % 5]);
    g("b", 0.35, 1.2, 0.41, 0.2, 0.5, 0.02, "#555c66");
    g("b", 0, 0.3, 0.41, 0.7, 0.18, 0.02, "#111317");
  };
  [437, 450.5].forEach((py) => item(366.5, py, -90, 1.05, 0.8, vendingMachine));
  item(367.5, 482, -90, 0.8, 0.65, (g) => { // machine à café
    g("b", 0, 0.9, 0, 0.8, 1.8, 0.65, "#23262b");
    g("b", 0, 1.35, 0.335, 0.55, 0.45, 0.01, "#4a7fd0");
    g("b", 0, 0.85, 0.335, 0.4, 0.3, 0.01, "#0d0e10");
  });
  // poubelles de tri (jaune) et ordures (noire)
  const bin = (color) => (g) => {
    g("b", 0, 0.5, 0, 0.55, 1.0, 0.42, "#9a9c9e");
    g("b", 0, 0.62, 0.215, 0.44, 0.66, 0.02, color);
    g("b", 0, 0.8, 0.23, 0.32, 0.18, 0.01, "#222222");
  };
  item(367.8, 425, -90, 0.55, 0.42, bin("#e2a61c"));
  item(367.8, 463, -90, 0.55, 0.42, bin("#2b2d30"));
  item(205.8, 384, 90, 0.55, 0.42, bin("#e2a61c"));
  item(205.8, 392, 90, 0.55, 0.42, bin("#2b2d30"));
  item(199.5, 355, -90, 0.55, 0.42, bin("#2b2d30")); // hall ouest
  item(199.5, 362.5, -90, 0.55, 0.42, bin("#e2a61c"));
  // meubles rouges à micro-ondes
  [209.5, 218.5].forEach((px) => item(px, 536.5, 180, 0.78, 0.55, (g) => {
    g("b", 0, 0.8, 0, 0.78, 1.6, 0.55, "#8f9296");
    g("b", 0, 0.45, 0.285, 0.68, 0.74, 0.02, "#c9242b");
    g("b", 0, 1.03, 0.285, 0.6, 0.22, 0.02, "#c9242b");
    g("b", 0, 1.36, 0.285, 0.58, 0.34, 0.02, "#1b1d20");
    g("b", -0.08, 1.36, 0.3, 0.34, 0.24, 0.01, "#3b4248");
  }));
  // réacteur d'avion sur son châssis
  // sous l'escalier sud, le long du mur du fond
  item(257, 532.5, 0, 3.0, 1.0, (g0) => {
    const k = 0.86; // mis à l'échelle pour passer sous la volée
    const g = (t, x, y, z, w, h, d, c, ry, rx, rz) => g0(t, x * k, y * k, z * k, w * k, h * k, d * k, c, ry, rx, rz);
    const lie = Math.PI / 2;
    g("c", -0.9, 1.15, 0, 1.0, 1.3, 1.0, "#2f2c29", 0, 0, lie);
    g("c", 0.05, 1.15, 0, 0.72, 0.65, 0.72, "#4a4540", 0, 0, lie);
    g("c", 0.9, 1.15, 0, 0.92, 1.1, 0.92, "#6a5f52", 0, 0, lie);
    [-1.55, -1.25, -0.95, -0.65, -0.3, 0.38, 0.65, 1.15, 1.47].forEach((x) =>
      g("c", x, 1.15, 0, x > 0.3 ? 0.99 : 1.07, 0.07, x > 0.3 ? 0.99 : 1.07, "#57504a", 0, 0, lie));
    g("c", 1.49, 1.15, 0, 0.4, 0.05, 0.4, "#141312", 0, 0, lie);
    g("b", -0.9, 1.75, 0, 1.2, 0.22, 0.55, "#26231f");
    [-1.3, 1.1].forEach((x) => [-0.42, 0.42].forEach((z) => g("b", x, 0.36, z, 0.08, 0.72, 0.08, "#17181a")));
    [-0.42, 0.42].forEach((z) => g("b", -0.1, 0.68, z, 2.5, 0.09, 0.08, "#17181a"));
  });
  // bancs en lattes
  item(305, 520, 90, 1.7, 0.45, (g) => {
    [-0.15, 0, 0.15].forEach((z) => g("b", 0, 0.45, z, 1.7, 0.04, 0.12, "#d8cfae"));
    [-0.72, 0.72].forEach((x) => g("b", x, 0.22, 0, 0.05, 0.44, 0.42, "#2b2b2b"));
  });
  // sphère métallique sur son pied, près du couloir est
  item(364, 377, -90, 0.9, 0.9, (g) => {
    [-0.3, 0.3].forEach((x) => g("b", x, 0.36, 0, 0.1, 0.8, 0.4, "#141414", 0, 0, x * 0.9));
    g("b", 0, 0.05, 0, 0.9, 0.1, 0.5, "#141414");
    g("s", 0, 1.05, 0, 0.8, 0.8, 0.8, "#c9cdd1");
  });
  // écran d'affichage au-dessus du couloir est
  box(X(329) - 0.12, 3.2, Z(180), 1.35, 0.75, 0.08, "#17191c");
  box(X(329) - 0.145, 3.2, Z(180), 1.23, 0.65, 0.1, "#6fc3d6");  

  // ---- Hall ouest (derrière les portes du milieu) ----
  // véhicule prototype tubulaire contre le mur sud
  item(166, 362, 0, 2.5, 1.2, (g) => {
    const ALU = "#c6cacd";
    [-0.45, 0.45].forEach((z) => {
      g("b", 0, 0.32, z, 2.1, 0.08, 0.08, ALU);
      [[-1.0, 0.65, 0.9], [-0.45, 1.05, 0], [0.45, 1.05, 0], [1.0, 0.65, -0.9]].forEach(([x, y, a]) =>
        g("b", x, y, z, a ? 0.05 : 0.9, a ? 0.8 : 0.05, 0.05, ALU, 0, 0, -a * 0.7));
    });
    [-1.0, -0.4, 0.3, 1.0].forEach((x) => g("b", x, 0.32, 0, 0.07, 0.07, 0.95, ALU));
    [[-0.8, -0.55], [-0.8, 0.55], [0.9, 0]].forEach(([x, z]) => {
      g("c", x, 0.3, z, 0.6, 0.1, 0.6, "#17181a", 0, Math.PI / 2);
      g("c", x, 0.3, z, 0.34, 0.12, 0.34, "#9aa0a4", 0, Math.PI / 2);
    });
    g("c", -0.35, 0.85, 0, 0.38, 0.04, 0.38, "#17181a", 0, 0, Math.PI / 2.6);
  });
  // panneau de liège au-dessus, boîtiers incendie rouges près de la cloison en biais
  box(X(170), 1.65, Z(370) - 0.12, 3.6, 1.1, 0.04, "#c29a6b");
  [-0.3, 0.12].forEach((dx) => box(X(103) + dx, 1.5, Z(370) - 0.14, 0.34, 0.7, 0.1, "#b3202a"));
  [-0.28, 0.14].forEach((dx) => box(X(103) + dx, 0.75, Z(370) - 0.13, 0.24, 0.55, 0.08, "#a01c24"));
  // cloison en biais : joints verticaux et vitrages
  {
    const ax = X(63), az = Z(331), bx = X(96), bz = Z(370), L = Math.hypot(bx - ax, bz - az);
    const ry = -Math.atan2(bz - az, bx - ax), nx = (bz - az) / L, nz = -(bx - ax) / L; // normale vers le hall
    const at = (q, y, w, h, c, off = 0.12) => box(ax + (bx - ax) * q + nx * off, y, az + (bz - az) * q + nz * off, w, h, 0.03, c, ry);
    for (let i = 0; i <= 5; i++) at(i / 5, 3.3, 0.04, 0.6, "#a8a69f");
    [0.1, 0.9].forEach((q) => at(q, 1.75, L * 0.16, 1.1, "#cfe0e2"));
  }
  // grilles d'exposition empilées devant la cloison
  item(91, 361, -49.8, 1.0, 0.3, (g) => {
    [-0.1, 0, 0.1].forEach((z, k) => {
      for (let i = 0; i <= 6; i++) g("b", -0.45 + i * 0.15, 1.05, z, 0.015, 1.9, 0.015, "#3a3d42");
      for (let j = 0; j <= 10; j++) g("b", 0, 0.15 + j * 0.185, z, 0.92, 0.015, 0.015, "#3a3d42");
    });
  });
  // petite table et deux chaises près de l'entrée
  item(50, 322, 0, 1.5, 0.8, (g) => {
    g("b", 0, 0.74, 0, 0.7, 0.04, 0.7, "#d9dbdc");
    g("c", 0, 0.37, 0, 0.09, 0.72, 0.09, "#a9abad");
    g("c", 0, 0.03, 0, 0.5, 0.04, 0.5, "#a9abad");
    [-0.58, 0.58].forEach((x) => {
      g("b", x, 0.46, 0, 0.44, 0.06, 0.44, "#2b2a29");
      g("b", x * 1.38, 0.76, 0, 0.06, 0.56, 0.44, "#2b2a29");
      g("b", x, 0.22, 0, 0.3, 0.44, 0.04, "#a9abad");
    });
  });
  // table contre la cloison vitrée
  item(197, 262, -90, 1.4, 0.7, (g) => {
    g("b", 0, 0.74, -0.05, 1.3, 0.05, 0.65, "#d9dbdc");
    [-0.58, 0.58].forEach((x) => g("b", x, 0.36, -0.05, 0.05, 0.72, 0.5, "#8a8d90"));
    chair(g, 0, 0.5, 1);
  });
  // bras robotisé sur son caisson, dans l'angle près des toilettes
  item(196.5, 188, 0, 0.9, 0.6, (g) => {
    g("b", 0, 0.4, 0, 0.9, 0.8, 0.55, "#6b3f30");
    [-0.09, 0.09].forEach((x) => g("c", x, 1.45, 0, 0.07, 1.3, 0.07, "#b9bfc4"));
    [1.15, 1.6, 2.05].forEach((y) => g("b", 0, y, 0, 0.3, 0.12, 0.16, "#8e959b"));
    g("b", 0.05, 2.3, 0, 0.14, 0.4, 0.12, "#7a2d26");
    g("c", -0.28, 0.93, 0.05, 0.24, 0.18, 0.24, "#b9bfc4", 0, Math.PI / 2);
  });

  // ---- Collisions ----
  const solids = []; // segments [ax, az, bx, bz, demi-épaisseur]
  const seg = (x1, y1, x2, y2, t = T / 2) => solids.push([X(x1), Z(y1), X(x2), Z(y2), t]);
  wallPieces.forEach((s) => seg(...s));
  DOORS.filter((d) => d.kind === "closed").forEach((d) => { const [a, b] = ends(d); seg(...a, ...b); });
  const solidRect = (px, py, w, d) => {
    const a = w / KX / 2, b = d / KY / 2;
    seg(px - a, py - b, px + a, py - b, 0); seg(px + a, py - b, px + a, py + b, 0);
    seg(px + a, py + b, px - a, py + b, 0); seg(px - a, py + b, px - a, py - b, 0);
  };
  TREES.forEach((t) => seg(t.x, t.y, t.x, t.y, t.r * (KX + KY) / 2));
  furniture.forEach((f) => solidRect(...f));

  function push(p, list) {
    for (let pass = 0; pass < 3; pass++)
      for (const [ax, az, bx, bz, t] of list) {
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        const u = l2 ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / l2)) : 0;
        const ex = p.x - ax - dx * u, ez = p.z - az - dz * u, dist = Math.hypot(ex, ez), min = R + t;
        if (dist < min && dist > 1e-6) { p.x += (ex / dist) * (min - dist); p.z += (ez / dist) * (min - dist); }
      }
  }

  // ---- Niveaux : hauteurs praticables en un point (rez-de-chaussée, escaliers, étage) ----
  function heights(x, z) {
    for (const { r: [x1, y1, x2, y2], dir, side } of STAIRS) {
      if (x < X(x1) || x > X(x2) || z < Z(y1) || z > Z(y2)) continue;
      const cx = (X(x1) + X(x2)) / 2, len = Z(y2) - Z(y1), run = len - 1.0, MID = 1.9;
      const v = len / 2 + dir * (z - (Z(y1) + Z(y2)) / 2); // distance depuis le pied
      const h = v > run ? MID : (x - cx) * side < 0 ? (MID * v) / run : MID + (MID * (run - v)) / run;
      return onUpper(x, z) ? [h, UP] : [h]; // pas de sol sous un escalier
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
    // à l'étage : on garde une marge avec les murs et les garde-corps
    if (h > UP - 0.01 && [[R, 0], [-R, 0], [0, R], [0, -R]].some(([a, b]) => floorAt(x + a, z + b, h) === null)) return null;
    return h;
  }
  // Déplacement de « from » vers « to » en glissant le long des murs (par petits pas) ; renvoie aussi la hauteur y
  function collide(from, to) {
    const dx = to.x - from.x, dz = to.z - from.z;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    const p = { x: from.x, z: from.z, y: from.y || 0 };
    for (let i = 0; i < n; i++) {
      const q = { x: p.x + dx / n, z: p.z + dz / n };
      if (p.y < 0.4) push(q, solids);
      else if (p.y > UP - 0.4) push(q, upperSolids);
      for (const [x, z] of [[q.x, q.z], [q.x, p.z], [p.x, q.z]]) {
        const h = stand(x, z, p.y);
        if (h !== null) { p.x = x; p.z = z; p.y = h; break; }
      }
    }
    return p;
  }
  // Un mur sépare-t-il les deux points ?
  function blocked(a, b) {
    const side = (px, pz, qx, qz, rx, rz) => Math.sign((qx - px) * (rz - pz) - (qz - pz) * (rx - px));
    return solids.some(([ax, az, bx, bz]) =>
      side(a.x, a.z, b.x, b.z, ax, az) * side(a.x, a.z, b.x, b.z, bx, bz) < 0 &&
      side(ax, az, bx, bz, a.x, a.z) * side(ax, az, bx, bz, b.x, b.z) < 0);
  }

  // ---- Vantaux mobiles ----
  const dirAngle = (dx, dz) => -Math.atan2(dz, dx);
  DOORS.forEach((d) => {
    const [a, b] = ends(d), ang = angleOf(d);
    let n = d.o === "v" ? [1, 0] : [-Math.sin(ang), Math.cos(ang)];
    n = [n[0] * d.side, n[1] * d.side];
    const leaf = (from, to) => {
      const hx = X(from[0]), hz = Z(from[1]), dx = X(to[0]) - hx, dz = Z(to[1]) - hz;
      const closed = dirAngle(dx, dz);
      let delta = dirAngle(n[0], n[1]) - closed;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      leaves.push({ x: hx, z: hz, closed, delta, w: Math.hypot(dx, dz) - 0.05, color: d.color, cx: X(d.x), cz: Z(d.y), px: d.x, py: d.y, auto: d.kind !== "closed", entrance: d.kind === "closed" && d.x === 30.5 });
    };
    if (d.double) { leaf(a, [d.x, d.y]); leaf(b, [d.x, d.y]); }
    else leaf(d.hinge < 0 ? a : b, d.hinge < 0 ? b : a);
  });

  // ---- Amphi AX12 (15 m × 15 m, coordonnées locales en mètres, tableau au nord) ----
  const amphi = [];
  {
    const { box, cyl, local } = builder(amphi);
    const DARK = "#1c1d1f", WOODL = "#c98a3c", TOP = "#e9e6dc";
    // estrade, marches et garde-corps noir
    box(-1.0, 0.3, -6.3, 7.6, 0.6, 2.2, "#9a9d9f");
    box(-1.0, 0.61, -6.3, 7.6, 0.02, 2.2, "#b9bcbd");
    [0.2, 0.4].forEach((h, i) => box(-4.25, h / 2, -4.7 - i * 0.28, 1.0, h, 0.3, "#8d9092"));
    [1.1, 1.35, 1.6].forEach((y) => box(-0.5, y, -5.22, 6.6, 0.04, 0.04, DARK));
    for (let x = -3.7; x <= 2.8; x += 1.08) box(x, 1.1, -5.22, 0.05, 1.05, 0.05, DARK);
    // bureau de l'enseignant et chaises sur l'estrade
    box(-3.1, 1.05, -6.4, 1.8, 0.9, 0.7, "#c9ccce"); box(-3.1, 1.52, -6.4, 1.9, 0.05, 0.75, TOP);
    box(-3.5, 1.82, -6.5, 0.55, 0.38, 0.05, DARK); box(-3.5, 1.58, -6.5, 0.08, 0.12, 0.06, DARK);
    // tableau blanc à deux panneaux, rails aluminium
    box(-0.9, 2.65, -7.37, 6.2, 3.35, 0.04, "#f4f6f6");
    [-4.1, 2.3].forEach((x) => box(x, 2.6, -7.3, 0.2, 3.8, 0.12, "#9ba1a6"));
    [1.0, 4.32].forEach((y) => box(-0.9, y, -7.33, 6.2, 0.06, 0.08, "#9ba1a6"));
    // portes turquoise (cadres) et porte-manteaux
    const hooks = (x, z, len, alongZ) => {
      box(x, 1.7, z, alongZ ? 0.04 : len, 0.06, alongZ ? len : 0.04, "#8a8f94");
      for (let u = -len / 2 + 0.1; u < len / 2; u += 0.28)
        box(x + (alongZ ? (x > 0 ? -0.05 : 0.05) : u), 1.66, z + (alongZ ? u : (z > 0 ? -0.05 : 0.05)), 0.05, 0.12, 0.05, "#b5b9bd");
    };
    hooks(-5.8, -7.35, 2.6, false); hooks(6.35, -7.35, 1.9, false);
    hooks(-1.8, 7.35, 10.4, false); hooks(7.35, 0, 12, true);
    // vitrage à cadre bois côté atrium (ouest), entre les deux portes
    box(-7.38, 2.4, 0, 0.04, 2.5, 7.4, "#cfe0e2");
    [1.15, 2.75, 3.65].forEach((y) => box(-7.33, y, 0, 0.07, 0.1, 7.4, WOOD));
    for (let z = -3.7; z <= 3.75; z += 1.06) box(-7.33, 2.4, z, 0.07, 2.55, 0.09, WOOD);
    // rangées : table longue blanche, sièges bois rabattables, pieds noirs
    for (let row = 0; row < 7; row++) {
      const z = -3.3 + row * 1.38;
      [[-4.4, 6], [0.6, 5]].forEach(([x0, n]) => {
        const w = n * 0.65;
        box(x0 + w / 2, 0.76, z, w, 0.04, 0.34, TOP);
        [x0 + 0.1, x0 + w / 2, x0 + w - 0.1].forEach((x) => box(x, 0.37, z, 0.07, 0.74, 0.07, DARK));
        for (let i = 0; i < n; i++) {
          const x = x0 + 0.325 + i * 0.65;
          box(x, 0.46, z + 0.52, 0.48, 0.05, 0.38, WOODL);
          box(x, 0.8, z + 0.74, 0.48, 0.36, 0.04, WOODL, 0, 0.12);
          box(x, 0.3, z + 0.72, 0.08, 0.6, 0.06, DARK);
        }
      });
    }
    // table et chaise à l'écart, corbeille, horloge
    box(6.5, 0.75, -3.0, 0.7, 0.05, 1.2, "#cfd2d4"); box(6.5, 0.37, -3.0, 0.06, 0.74, 0.9, "#cfd2d4");
    box(5.8, 0.46, -3.0, 0.42, 0.05, 0.42, WOODL); box(5.6, 0.75, -3.0, 0.04, 0.4, 0.42, WOODL);
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([a, b]) => box(5.8 + a, 0.22, -3.0 + b, 0.04, 0.44, 0.04, RAIL));
    cyl(-6.6, 0.3, -6.6, 0.55, 0.6, 0.55, "#2c2e30");
    cyl(6.0, 3.6, -7.34, 0.5, 0.04, 0.5, "#222222", 0, Math.PI / 2); cyl(6.0, 3.6, -7.31, 0.43, 0.03, 0.43, "#ffffff", 0, Math.PI / 2);
  }

  // ---- Sol du Hall A : béton désactivé, bandes et cercles de pavés (photos) ----
  function paintFloor(g, W, Hh) {
    const sx = W / SIZE[0], sz = Hh / SIZE[1];
    const u = (px) => (X(px) + SIZE[0] / 2) * sx, v = (py) => (Z(py) + SIZE[1] / 2) * sz;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = "#cbc3b9"; g.fillRect(0, 0, W, Hh);
    ["#b3aba1", "#ded7cd", "#a79f95", "#e8e2da"].forEach((c) => {
      g.fillStyle = c;
      for (let i = 0; i < 14000; i++) g.fillRect(rnd() * W, rnd() * Hh, 3, 3);
    });
    const band = (pts, wm = 0.28) => { // bande de briques rouges
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(u(x), v(y)) : g.moveTo(u(x), v(y))));
      g.setLineDash([]); g.strokeStyle = "#97695c"; g.lineWidth = wm * sx; g.stroke();
      g.setLineDash([2, 0.11 * sx]); g.strokeStyle = "#b9a79b"; g.stroke(); g.setLineDash([]);
    };
    band(rect(208, 185, 364.5, 534), 0.9); // bordure de briques le long des murs
    band([[250, 189], [250, 530]], 0.45);  // allée nord-sud
    band([[212, 315], [250, 315]]); band([[330, 315], [361, 315]]);
    const ring = (x, y, r0, r1) => { // couronnes de pavés
      for (let r = r0; r < r1; r += 0.2) {
        const n = Math.round((2 * Math.PI * r) / 0.24);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          g.save(); g.translate(u(x) + Math.cos(a) * r * sx, v(y) + Math.sin(a) * r * sz); g.rotate(a);
          g.fillStyle = r > r1 - 0.2 ? "#97695c" : ["#b7a591", "#c4b29d", "#a99682"][(i + Math.round(r * 5)) % 3];
          g.fillRect(-0.09 * sx, -0.11 * sz, 0.18 * sx, 0.21 * sz);
          g.restore();
        }
      }
    };
    TREES.forEach((t) => ring(t.x, t.y, t.r * (KX + KY) / 2, t.r * (KX + KY) / 2 + 1.25));
    ring(285.5, 489, 0.2, 2.0);
    // hall ouest : carrelage clair à carreaux de 35 cm
    g.save();
    g.beginPath();
    [[30.5, 180], [202.3, 180], [202.3, 370], [96, 370], [63, 331], [30.5, 331]].forEach(([x, y], i) => (i ? g.lineTo(u(x), v(y)) : g.moveTo(u(x), v(y))));
    g.clip();
    g.fillStyle = "#c9c3bf"; g.fillRect(u(30.5), v(180), u(202.3) - u(30.5), v(370) - v(180));
    g.strokeStyle = "#a39c97"; g.lineWidth = 2;
    for (let x = u(30.5); x < u(202.3); x += 0.35 * sx) { g.beginPath(); g.moveTo(x, v(180)); g.lineTo(x, v(370)); g.stroke(); }
    for (let y = v(180); y < v(370); y += 0.35 * sz) { g.beginPath(); g.moveTo(u(30.5), y); g.lineTo(u(202.3), y); g.stroke(); }
    g.restore();
    ROOMS.forEach((p) => { // sol vert dans les salles
      g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(u(x), v(y)) : g.moveTo(u(x), v(y))));
      g.fillStyle = "#527c66"; g.fill();
    });
  }

  // Condamne une porte (repérée par sa position sur la carte) : plus de vantail mobile, passage bloqué
  function closeDoor(px, py) {
    const d = DOORS.find((o) => o.x === px && o.y === py);
    if (!d) return;
    const [a, b] = ends(d);
    seg(...a, ...b);
    leaves.forEach((l) => { if (l.px === px && l.py === py) l.hidden = true; });
  }

  // Panneaux verticaux « AMPHI » à côté des portes d'AX10 et AX12 : [x, y, normale x, normale y]
  const SIGNS = [[368.5, 219, -1, 0], [368.5, 300, -1, 0], [371.5, 410, -1, 0], [371.5, 498, -1, 0]];

  // Impose à rooms.json les dimensions, points d'arrivée et portes du hall A et d'AX12
  const r2 = (v) => Math.round(v * 100) / 100;
  const to = (id, x, z, rotation, width, link, gate) =>
    ({ to: id, position: [r2(x), 1.4, r2(z)], rotation, width, ...(link && { link }), ...(gate && { gate }) });
  function layout(data) {
    const AX = { x: (371.5 + 533) / 2, y: (369.7 + 539.7) / 2 };
    const lx = (px) => (px - AX.x) * KX, lz = (py) => (py - AX.y) * KY;
    data.rooms.forEach((r) => {
      if (r.id === "hall-a")
        Object.assign(r, {
          size: SIZE.map(r2), height: H, spawn: [r2(X(287)), 0, r2(Z(430))],
          doors: [
            to("ax12", X(371.5), Z(396), -90, 1.55, "w1"), to("ax12", X(371.5), Z(512), -90, 1.55, "w2"),
            to("ax12", X(493), Z(369.7), 180, 1.55, "n"), to("ax12", X(507.5), Z(539.7), 0, 1.55, "s"),
            to("hall-b", X(533) - 0.04, Z(340), -90, 3.4, null, "videoDone"),
            ...(data.rooms.some((o) => o.id === "bureau-profs") ? [to("bureau-profs", X(110), Z(89.5), 0, 1.55, null, "qrOk")] : []),
          ],
        });
      if (r.id === "ax12")
        Object.assign(r, {
          size: [15, 15], height: 4.5, floor: "#4f7d66", wall: "#eef0ee", spawn: [0, 0, 6.5],
          doors: [
            to("hall-a", -7.38, lz(396), 90, 1.55, "w1", "videoDone"), to("hall-a", -7.38, lz(512), 90, 1.55, "w2", "videoDone"),
            to("hall-a", lx(493), -7.38, 0, 1.55, "n", "videoDone"), to("hall-a", lx(507.5), 7.38, 180, 1.55, "s", "videoDone"),
          ],
        });
    });
    return data;
  }

  const sets = { hall, amphi };
  const HallA = { KX, KY, X, Z, PX, PY, SIZE, H, UP, STAIRS, heights, upper, upperSolids, DOORS, LABELS, ROOMS, sets, boxes: hall, leaves, solids, collide, blocked, closeDoor, paintFloor, layout, SIGNS };

  // ---- Composants A-Frame ----
  if (root.AFRAME) {
    // Toutes les boîtes d'une même couleur sont fusionnées : peu d'appels de rendu (important sur Quest)
    // Les primitives d'une même couleur sont fusionnées : peu d'appels de rendu (important sur Quest)
    AFRAME.registerComponent("halla-geo", {
      schema: { default: "hall" },
      init() {
        const units = {
          b: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
          c: new THREE.CylinderGeometry(0.5, 0.5, 1, 14).toNonIndexed(),
          s: new THREE.SphereGeometry(0.5, 16, 12).toNonIndexed(),
        };
        const groups = {};
        const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), q = new THREE.Quaternion(), e = new THREE.Euler();
        const v = new THREE.Vector3(), s = new THREE.Vector3();
        sets[this.data].forEach((b) => {
          const g = groups[b.c] || (groups[b.c] = { pos: [], nor: [] });
          const bp = units[b.t].attributes.position, bn = units[b.t].attributes.normal;
          q.setFromEuler(e.set(b.r[0], b.r[1], b.r[2], "YXZ"));
          m.compose(v.set(...b.p), q, s.set(...b.s));
          nm.getNormalMatrix(m);
          for (let i = 0; i < bp.count; i++) {
            v.fromBufferAttribute(bp, i).applyMatrix4(m); g.pos.push(v.x, v.y, v.z);
            v.fromBufferAttribute(bn, i).applyMatrix3(nm).normalize(); g.nor.push(v.x, v.y, v.z);
          }
        });
        const group = new THREE.Group();
        for (const c in groups) {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.Float32BufferAttribute(groups[c].pos, 3));
          geo.setAttribute("normal", new THREE.Float32BufferAttribute(groups[c].nor, 3));
          // couleur sur 8 chiffres (#rrggbbaa) = matériau transparent (vitres)
          const alpha = c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1;
          group.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c.slice(0, 7), transparent: alpha < 1, opacity: alpha, depthWrite: alpha === 1 })));
        }
        Object.values(units).forEach((u) => u.dispose());
        this.el.setObject3D("mesh", group);
      },
    });

    // Les portes s'ouvrent quand le joueur (ou un autre avatar) s'approche
    AFRAME.registerComponent("halla-doors", {
      init() {
        const knob = new THREE.MeshLambertMaterial({ color: "#d0d0d0" });
        const glass = new THREE.MeshLambertMaterial({ color: "#c4d6d4" });
        const frame = new THREE.MeshLambertMaterial({ color: WOOD });
        this.items = leaves.filter((l) => !l.hidden).map((l) => {
          const pivot = new THREE.Group();
          pivot.position.set(l.x, l.y || 0, l.z);
          pivot.rotation.y = l.closed;
          const add = (w, h, d, mat, x, y) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
            mesh.position.set(x, y, 0);
            pivot.add(mesh);
          };
          add(l.w, DOOR_H - 0.06, 0.06, new THREE.MeshLambertMaterial({ color: l.color }), l.w / 2, DOOR_H / 2);
          add(Math.min(0.36, l.w * 0.45), 0.66, 0.068, frame, l.w * 0.6, 1.62);
          add(Math.min(0.27, l.w * 0.35), 0.57, 0.075, glass, l.w * 0.6, 1.62);
          if (l.entrance) add(l.w - 0.22, 1.9, 0.08, glass, l.w / 2, 1.25); // entrée vitrée
          add(0.05, 0.18, 0.12, knob, l.w - 0.1, 1.05);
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
          const near = who.some((p) => Math.hypot(p.x - it.l.cx, p.z - it.l.cz) < 1.8 && Math.abs((p.y || 0) - (it.l.y || 0) - 1.6) < 1.3);
          it.t += ((near ? 1 : 0) - it.t) * k;
          it.pivot.rotation.y = it.l.closed + it.l.delta * it.t;
          if (!this.bds || !this.bds.length) this.bds = Array.from(document.querySelectorAll(".hboard"));
          this.bds.forEach((b) => { if (Math.abs(+b.dataset.cx - it.l.cx) < 0.01 && Math.abs(+b.dataset.cz - it.l.cz) < 0.01 && b.object3D) b.object3D.visible = it.t < 0.15; });
        });
      },
    });
  }

  root.HallA = HallA;
  if (typeof module !== "undefined") module.exports = HallA;
})(typeof window !== "undefined" ? window : globalThis);
