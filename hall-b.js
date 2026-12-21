// Rez-de-chaussée du Hall B, relevé sur la carte « map hall b ».
// Mêmes échelle et conventions que hall-a.js (AX12 = 15 m × 15 m, soit 195 × 207 px sur la carte combinée).
// Les coordonnées « plan » sont en PIXELS de la carte map_hall_b (haut de la carte = -z).
(function (root) {
  const KX = 15 / 195, KY = 15 / 207;
  const CX = 320.5, CY = 431.5;                 // centre du bâtiment sur le plan
  const X = (px) => (px - CX) * KX;
  const Z = (py) => (py - CY) * KY;
  const PX = (x) => x / KX + CX, PY = (z) => z / KY + CY;
  const X0 = 10, X1 = 631, Y0 = 20, Y1 = 843;   // enveloppe du bâtiment
  const SIZE = [(X1 - X0) * KX, (Y1 - Y0) * KY];
  // H1 : plafond du rez-de-chaussée (sous la dalle de l'étage) ; UP : sol fini de l'étage ; H : sous la verrière (mesuré sur les photos : les colonnes font ~4,4 m)
  const H1 = 5.2, UP = 5.6, H = 9.4, T = 0.18, DOOR_H = 2.4, R = 0.28;
  const TEAL = "#2a9aa6", RAIL = "#12717c", WOOD = "#9a5a26", WHITE = "#e6e1d8", GREY = "#8b9097";
  const ATR = [212, 200, 426, 715];             // atrium central (ouvert sur 2 niveaux)
  // passerelle est-ouest du premier étage, posée sur les colonnes (230,444) et (418,440) : largeur = celle du couloir vers le hall B ; y = bord sud (px carte), centrée sur la ligne des colonnes (y = 442)
  const BR = { w: 3.0, y: 442 + 1.5 / KY };
  // grand escalier : 32 marches en tout ; la 17e est le début du palier plat, la 32e est le sol de l'étage (contremarche = UP / 32)
  const ST = { n1: 17, n2: 15, LD: 2.6, HL: (UP * 17) / 32 };

  const rect = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]];
  const poly = (...p) => [...p, p[0]];
  const ROOMS = [
    poly([63,20],[213,20],[213,98],[88,98],[63,76]),                                   // secrétariat 1
    poly([213,20],[330,20],[330,193],[273,193],[230,151],[213,151]),                    // secrétariat 2
    poly([330,20],[437,20],[437,168],[400,193],[330,193]),
    poly([437,20],[517,20],[517,146],[486,168],[437,168]),
    poly([517,20],[631,20],[631,113],[558,113],[558,146],[517,146]),
    poly([558,113],[631,113],[631,180],[589,180],[558,158]),
    rect(10,152,51,238),                                                                // cage d'escalier (angle bibliothèque)
    poly([51,152],[88,152],[88,137],[155,137],[212,201],[212,331],[168,371],[10,371],[10,238],[51,238]), // bibliothèque
    poly([42,444],[207,444],[207,652],[10,652],[10,456],[42,456]),                      // Bx30 (amphi)
    rect(145,652,207,686),
    poly([10,652],[145,652],[145,687],[124,706],[119,711],[105,723],[10,723]),
    poly([10,723],[105,723],[119,711],[122,714],[137,732],[117,752],[117,843],[10,843]),
    poly([117,752],[155,716],[207,716],[207,843],[117,843]),                            // salle informatique libre
    rect(207,716,267,778), rect(207,778,267,843),
    poly([426,245],[476,209],[567,209],[567,378],[475,378],[426,338]), rect(567,209,631,378), // cafétéria
    poly([427,544],[427,475],[474,442],[567,442],[567,544]),                            // Pelv'House
    rect(427,544,567,647), rect(567,442,631,611),
    poly([567,611],[631,611],[631,646],[593,646],[567,632]),                            // tour d'escalier SE
    poly([427,689],[470,689],[498,719],[498,843],[427,843]),
    poly([498,719],[539,719],[539,752],[631,752],[631,843],[498,843]),
    poly([539,712],[562,686],[631,686],[631,752],[539,752]),
  ];
  const WALLS = [...ROOMS,
    [[X0,Y0],[X1,Y0],[X1,Y1],[X0,Y1],[X0,Y0]],                       // façades (la façade ouest est la limite avec le hall A)
    [[486,168],[486,209]], [[487,378],[487,442]], [[439,647],[439,689]], // cloisons-sas
    [[267,716],[427,716]],                                              // mur du hall sud
  ];

  // Porte : (x, y) centre sur la carte, o = "h" | "v" | angle, w en px, « vers » = point côté où le vantail s'ouvre
  const D = (x, y, o, w, [tx, ty], color = TEAL, kind = "room") => {
    const a = o === "h" ? 0 : o === "v" ? Math.PI / 2 : o;
    const n = o === "v" ? [1, 0] : [-Math.sin(a), Math.cos(a)];
    const side = Math.sign(n[0] * (tx - x) + n[1] * (ty - y)) || 1;
    return { x, y, o, hinge: 1, side, w, color, kind };
  };
  const DD = (...a) => ({ ...D(...a), double: true });
  const DOORS = [
    // entrées sur l'extérieur (fermées : on ne sort pas du bâtiment)
    D(39,20,"h",22,[39,50],GREY,"closed"), D(631,33,"v",22,[660,33],GREY,"closed"), D(631,827,"v",23,[660,827],GREY,"closed"),
    DD(301,843,"h",48,[301,870],GREY,"closed"), DD(351,843,"h",48,[351,870],GREY,"closed"),
    // secrétariats et bureaux du nord
    D(188,98,"h",24,[188,70]), D(303,193,"h",23,[303,170],TEAL,"closed"), D(355,193,"h",23,[355,170]), D(330,38,"v",21,[350,38]), D(213,60,"v",21,[235,60]),
    D(520,33,"v",22,[540,33]), D(540,146,"h",20,[540,125]),
    D(501.5,157,Math.atan2(-22,31),32,[490,120]), D(573.5,167.5,Math.atan2(22,31),30,[600,140]), D(486,189,"v",18,[505,189]),
    // bibliothèque
    D(74,152,"h",24,[74,180]), D(38.5,152,"h",22,[38,180]), D(190.5,351,Math.atan2(-40,44),26,[170,330]),
    // Bx30 (amphi), réserve, salles de l'angle sud-ouest
    D(26,456,"h",22,[26,480]), D(207,472,"v",21,[180,472],GREY), D(207,663.5,"v",17,[180,664]),
    D(134,696.5,Math.atan2(-19,20),28,[110,690]), D(129,722.5,Math.atan2(19,16),25,[108,732]),
    // salle informatique (porte à digicode : portail) et salles voisines
    D(190.5,716,"h",20,[190,745],TEAL,"closed"), D(247,716,"h",18,[247,745]), D(267,797,"v",18,[240,797]),
    D(306,716,"h",18,[306,745]), D(336,716,"h",18,[336,745]),
    // cafétéria
    D(426,260,"v",20,[450,260]), D(445.5,352,Math.atan2(40,49),22,[470,335]), D(567,288,"v",22,[590,288]),
    DD(487,410,"v",46,[460,410],TEAL,"room"),                                                // vers le hall C
    // bloc est-sud (Pelv'House, salles, escalier)
    D(427,495,"v",26,[450,495]), D(427,618,"v",24,[450,618]), D(567,521.5,"v",21,[590,521]), D(580,639,Math.atan2(14,26),29,[595,622]),
    D(439,669,"v",18,[460,669]),
    D(481,701,Math.atan2(30,28),28,[465,725]), D(498,826,"v",22,[470,826]),
    D(519,719,"h",22,[519,745]), D(551.5,699,Math.atan2(-26,23),25,[590,720]),
  ];

  const LABELS = [ // [texte, x, y, normale x, normale y] : plaque côté hall
    ["Secrétariat",188,98,0,1], ["Secrétariat",303,193,0,1],
    ["Bibliothèque",74,152,0,-1], ["Bibliothèque",190.5,351,0.74,0.67],
    ["Bx30 · Amphi",207,472,1,0], ["Bx30",26,456,0,-1],
    ["Salle info",190.5,716,0,-1],
    ["Cafétéria",426,260,-1,0], ["Cafétéria",445.5,352,-0.63,0.77],
    ["Pelv'House",427,495,-1,0], ["Vers hall C",487,410,-1,0],
  ];

  // Grands arbres en jardinière (carrés verts de la carte)
  const TREES = [
    { x: 280, y: 265, w: 3.1, d: 2.9, kind: "bamboo", seed: 11 },
    { x: 356, y: 321, w: 3.1, d: 2.9, kind: "palm", seed: 23 },
    { x: 280, y: 501, w: 3.1, d: 2.9, kind: "palm", seed: 37 },
  ];
  // Escaliers (rectangles bordeaux de la carte) : emprise, sens de montée, côté de la passerelle, mur rejoint.
  // dir : 1 = on monte vers le bas de la carte (flèche ↓), -1 = vers le haut (flèche ↑).
  // out : la passerelle prolonge la plate-forme haute, à l'opposé de la montée, jusqu'à la coursive.
  const STAIRS = [
    { r: [13, 177, 48, 233], dir: 1, side: 1, wall: 152, walk: false },                    // flèche ↓ (angle bibliothèque)
    // grand escalier : volée droite (pied au sud, flèche ↑) jusqu'à la passerelle du premier étage ; seul le bas (y > 588) est infranchissable
    { r: [333, BR.y, 368, 634], dir: -1, side: -1, wall: 715, walk: false, straight: true, block: [333, 572, 368, 634] },
  ];
  const MC = [265, 582, 309, 630];                              // monte-charge (carré rose de la carte)
  const TOWER = [590, 614, 628, 641];                          // tour d'escalier en acier (angle sud-est)
  const COLUMNS = [[230, 444, UP - 0.6], [230, 652, H1], [418, 440, UP - 0.6], [418, 652, H1]]; // [x, y, hauteur] : elles s'arrêtent sous la dalle de l'étage
  // colonnes rondes portant la passerelle (près de Bx30 et de Pelv'House) et la 1re partie du grand escalier (près du bras robot)
  const BCOLS = (() => { // colonne sous le palier plat du grand escalier
    const len = (634 - BR.y) * KY, t = (len - ST.LD) / (ST.n1 + ST.n2);
    return [[350.5, 634 - (ST.n1 * t + ST.LD / 2) / KY, ST.HL - 0.4]];
  })();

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
  const { box, cyl, sph, local } = builder(hall);
  const along = (x1, y1, x2, y2, y, h, t, c, extra = 0) => {
    const ax = X(x1), az = Z(y1), bx = X(x2), bz = Z(y2);
    box((ax + bx) / 2, y, (az + bz) / 2, Math.hypot(bx - ax, bz - az) + extra, h, t, c, -Math.atan2(bz - az, bx - ax));
  };


  // ---- Murs du rez-de-chaussée ----
  wallPieces.forEach((s) => {
    along(...s, H1 / 2, H1, T, WHITE, T * 0.9);
    along(...s, 0.05, 0.1, T + 0.04, "#8a5a50", T * 0.9);       // plinthe
  });
  DOORS.forEach((d) => { // cadre bois + imposte turquoise
    const [a, b] = ends(d);
    along(...a, ...b, (H1 + DOOR_H) / 2, H1 - DOOR_H, T, WHITE);
    along(...a, ...b, (3.05 + DOOR_H) / 2, 3.05 - DOOR_H, T + 0.03, d.color);
    [DOOR_H, 3.08].forEach((y) => along(...a, ...b, y, 0.09, T + 0.07, WOOD, 0.09));
    [a, b].forEach((p) => box(X(p[0]), 3.1 / 2, Z(p[1]), 0.09, 3.1, T + 0.07, WOOD, -Math.atan2((b[1] - a[1]) * KY, (b[0] - a[0]) * KX)));
  });

  // Cloisons vitrées à cadre bois côté atrium (bibliothèque, Bx30, cafétéria, Pelv'House, secrétariats) comme sur les photos
  const GLAZED = [
    [212,201,212,331], [155,137,212,201], [212,331,168,371], [168,371,155,371],
    [207,444,207,652], [42,444,207,444],
    [426,245,426,338], [426,245,476,209], [426,338,475,378],
    [427,475,427,647], [427,475,474,442],
    [273,193,400,193], [230,151,273,193], [400,193,437,168], [330,168,330,193],
  ];
  GLAZED.forEach((g) => cut(g, DOORS).forEach((s) => {
    const ax = X(s[0]), az = Z(s[1]), bx = X(s[2]), bz = Z(s[3]), L = Math.hypot(bx - ax, bz - az);
    if (L < 0.5) return;
    along(...s, 2.025, 2.15, T + 0.02, "#9fb0aa");
    [0.95, 2.3, 3.1].forEach((y) => along(...s, y, 0.09, T + 0.08, WOOD));
    const n = Math.max(1, Math.round(L / 1.35)), ry = -Math.atan2(bz - az, bx - ax);
    for (let i = 0; i <= n; i++) box(ax + ((bx - ax) * i) / n, 2.025, az + ((bz - az) * i) / n, 0.09, 2.2, T + 0.08, WOOD, ry);
  }));

  // Plafonds bas : tout le bâtiment sauf l'atrium, ouvert sur deux niveaux sous la verrière
  [[X0, Y0, X1, ATR[1]], [X0, ATR[3], X1, Y1], [X0, ATR[1], ATR[0], ATR[3]], [ATR[2], ATR[1], X1, ATR[3]]].forEach(([x1, y1, x2, y2]) =>
    box((X(x1) + X(x2)) / 2, H1 + 0.04, (Z(y1) + Z(y2)) / 2, X(x2) - X(x1), 0.08, Z(y2) - Z(y1), "#f2f2ee"));
  // plafonniers (sous les plafonds bas) et lumières de la verrière
  for (let px = 40; px <= 620; px += 60) for (let py = 40; py <= 830; py += 60)
    if (!(px > ATR[0] - 8 && px < ATR[2] + 8 && py > ATR[1] - 8 && py < ATR[3] + 8)) box(X(px), H1 - 0.01, Z(py), 0.9, 0.03, 0.9, "#fffdf5");
  for (const px of [250, 320, 390]) for (let py = 230; py <= 690; py += 60) box(X(px), H - 0.03, Z(py), 2.6, 0.05, 3.2, "#ffffff");
  // poutres blanches sous la verrière
  for (let py = 215; py <= 700; py += 55) box((X(ATR[0]) + X(ATR[2])) / 2, H - 0.3, Z(py), X(ATR[2]) - X(ATR[0]), 0.45, 0.35, "#e8e8e3");

  // ---- Étage (décor) : murs, fenêtres, coursive à garde-corps bleu canard autour de l'atrium ----
  const UPPER = [
    [ATR[0], ATR[1], ATR[2], ATR[1], 0, 1, true], [ATR[2], ATR[1], ATR[2], ATR[3], -1, 0, true],
    [ATR[2], ATR[3], ATR[0], ATR[3], 0, -1, true], [ATR[0], ATR[3], ATR[0], ATR[1], 1, 0, true],
  ];
  UPPER.forEach(([x1, y1, x2, y2, nx, ny, gallery]) => {
    const ax = X(x1), az = Z(y1), bx = X(x2), bz = Z(y2), L = Math.hypot(bx - ax, bz - az);
    const ry = Math.atan2(nx, ny), ux = (bx - ax) / L, uz = (bz - az) / L;
    const put = (u, y, off, w, h, d, c, rz = 0) => box(ax + ux * u + nx * off, y, az + uz * u + ny * off, w, h, d, c, ry, 0, rz);
    put(L / 2, (H1 + H) / 2, 0, L, H - H1, 0.12, WHITE);
    const west = false;
    const n = west ? 0 : Math.floor(L / 2.4);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * (L / n);
      if (i % 3 === 1) { put(u, UP + 1.1, 0.08, 1.15, 2.2, 0.04, TEAL); put(u, UP + 1.5, 0.11, 0.2, 0.6, 0.02, "#e8d9a8"); }
      else { put(u, UP + 1.65, 0.08, 1.7, 1.3, 0.04, WOOD); put(u, UP + 1.65, 0.11, 1.54, 1.14, 0.02, "#2f3a40"); }
    }
    if (!gallery) return;
    const G = 1.3, inset = L > 2 * G ? G : 0;
    put(L / 2, UP - 0.18, G / 2, L, 0.36, G, WHITE);
    const len = L - 2 * inset;
    // ouverture dans le garde-corps des côtés est/ouest là où la passerelle rejoint la coursive
    const gap = nx !== 0 ? [(Z(BR.y) - BR.w - az) / uz, (Z(BR.y) - az) / uz].sort((a, b) => a - b) : null;
    const segs = gap ? [[inset, gap[0]], [gap[1], L - inset]] : [[inset, L - inset]];
    segs.forEach(([a, b]) => {
      const sl = b - a;
      if (sl <= 0.05) return;
      const mid = (a + b) / 2;
      [UP + 1.05, UP + 0.75, UP + 0.15].forEach((y) => put(mid, y, G - 0.03, sl, 0.05, 0.05, RAIL));
      put(mid, UP + 0.43, G - 0.03, sl, 0.5, 0.015, "#3d8f98");
      const m = Math.max(1, Math.round(sl / 1.5));
      for (let i = 0; i <= m; i++) {
        const u = a + (sl * i) / m;
        put(u, UP + 0.4, G, 0.06, 1.35, 0.06, RAIL);
        put(u, UP - 0.38, G, 0.14, 0.14, 0.04, RAIL, Math.PI / 4);
      }
    });
  });

  // ---- Passerelle du premier étage : traverse le hall d'est en ouest, entre les deux vides, et reçoit le grand escalier ----
  {
    const xa = X(ATR[0]) + 1.3, xb = X(ATR[2]) - 1.3, zs = Z(BR.y), zc = zs - BR.w / 2, cxm = (xa + xb) / 2, Lw = xb - xa;
    box(cxm, UP - 0.3, zc, Lw, 0.6, BR.w, WHITE);               // dalle épaisse de la passerelle
    box(cxm, UP + 0.008, zc, Lw, 0.012, 0.3, TEAL);
    const guard = (z, a, b) => {
      const l = b - a, mid = (a + b) / 2;
      if (l <= 0.05) return;
      [UP + 1.05, UP + 0.75, UP + 0.15].forEach((y) => box(mid, y, z, l, 0.05, 0.05, RAIL));
      box(mid, UP + 0.43, z, l, 0.5, 0.015, "#3d8f98");
      const m = Math.max(1, Math.round(l / 1.5));
      for (let i = 0; i <= m; i++) box(a + (l * i) / m, UP + 0.4, z, 0.06, 1.35, 0.06, RAIL);
    };
    guard(zs - BR.w + 0.03, xa, xb);                       // côté nord, continu
    guard(zs - 0.03, xa, X(333));                          // côté sud, ouverture à l'arrivée de l'escalier
    guard(zs - 0.03, X(368), xb);
    BCOLS.forEach(([px, py, h]) => { // fût blanc de 0,5 m, base en carreaux, chapiteau évasé sous la dalle
      const x = X(px), z = Z(py);
      cyl(x, h / 2, z, 0.5, h, 0.5, WHITE);
      cyl(x, 0.07, z, 0.62, 0.14, 0.62, "#b5806a");
      cyl(x, h - 0.12, z, 0.8, 0.24, 0.8, WHITE);
    });
  }

  // appliques rondes
  [[320,200,0,1], [320,715,0,-1], [212,450,1,0], [426,450,-1,0], [212,300,1,0], [426,300,-1,0]].forEach(([px, py, nx, ny]) =>
    sph(X(px) + nx * 0.12, 3.35, Z(py) + ny * 0.12, 0.3, 0.3, 0.14, "#f7f5ec", Math.atan2(nx, ny)));

  // ---- Grands arbres en jardinière carrelée à banquette de bois (bambou, palmier) ----
  TREES.forEach((t) => {
    const x = X(t.x), z = Z(t.y), hw = t.w / 2, hd = t.d / 2;
    let seed = t.seed;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const TILE = "#dccfb6", JOINT = "#b8a98c";
    box(x, 0.26, z - hd + 0.1, t.w, 0.52, 0.2, TILE); box(x, 0.26, z + hd - 0.1, t.w, 0.52, 0.2, TILE);
    box(x - hw + 0.1, 0.26, z, 0.2, 0.52, t.d - 0.4, TILE); box(x + hw - 0.1, 0.26, z, 0.2, 0.52, t.d - 0.4, TILE);
    [0.17, 0.34].forEach((y) => {
      box(x, y, z - hd + 0.005, t.w, 0.015, 0.02, JOINT); box(x, y, z + hd - 0.005, t.w, 0.015, 0.02, JOINT);
      box(x - hw + 0.005, y, z, 0.02, 0.015, t.d, JOINT); box(x + hw - 0.005, y, z, 0.02, 0.015, t.d, JOINT);
    });
    box(x, 0.45, z, t.w - 0.4, 0.1, t.d - 0.4, "#33291f");                      // terre
    box(x, 0.56, z - hd + 0.12, t.w + 0.08, 0.06, 0.42, "#9a6a3a"); box(x, 0.56, z + hd - 0.12, t.w + 0.08, 0.06, 0.42, "#9a6a3a");
    box(x - hw + 0.12, 0.56, z, 0.42, 0.06, t.d - 0.5, "#9a6a3a"); box(x + hw - 0.12, 0.56, z, 0.42, 0.06, t.d - 0.5, "#9a6a3a");
    if (t.kind === "bamboo") {
      const greens = ["#4f7a3a", "#6f9a4a", "#3f6a30", "#8aa24a", "#b78a52"];
      for (let i = 0; i < 26; i++) {
        const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.95, h = 3.6 + rnd() * 1.8, lean = (rnd() - 0.5) * 0.16;
        const sx = x + Math.cos(a) * r, sz = z + Math.sin(a) * r;
        cyl(sx + lean * h * 0.5, 0.5 + h / 2, sz, 0.05, h, 0.05, i % 2 ? "#9a8f4a" : "#7d8a3e", 0, 0, -lean);
        for (let k = 0; k < 40; k++) {
          const y = 1.4 + rnd() * (h - 1.2), q = 0.15 + rnd() * 0.7 * (y / 5);
          const b = rnd() * 6.28;
          box(sx + lean * y + Math.cos(b) * q, 0.5 + y, sz + Math.sin(b) * q, 0.34, 0.012, 0.07, greens[rnd() < 0.15 ? 4 : (k + i) % 4], rnd() * 6.28, rnd() * 0.8 - 0.4, rnd() * 0.8 - 0.4);
        }
      }
    } else {
      const trunk = (dx, dz, h, lean) => cyl(x + dx + lean * h * 0.5, 0.5 + h / 2, z + dz, 0.22, h, 0.22, "#6b5a45", 0, 0, -lean);
      trunk(0, 0, 2.7, 0.04); trunk(0.3, 0.2, 2.1, 0.1); trunk(-0.3, -0.2, 1.7, -0.12);
      for (let f = 0; f < 20; f++) {
        const a = (f / 20) * 6.28 + rnd() * 0.3, top = 2.5 + rnd() * 0.9, len = 2.3 + rnd() * 0.7, up = 0.8 + rnd() * 0.6, b = up / (2 * len * 0.55);
        const N = 9, ds = len / N;
        for (let i = 0; i < N; i++) {
          const s0 = (i + 0.5) * ds, y = top + up * s0 - b * s0 * s0, tilt = Math.atan(up - 2 * b * s0);
          box(x + Math.cos(a) * (0.15 + s0 * Math.cos(tilt)), 0.5 + y, z + Math.sin(a) * (0.15 + s0 * Math.cos(tilt)), ds * 1.25, 0.015, 0.4 * (1 - 0.65 * i / N), i % 3 === 0 ? "#6d8f80" : "#46705a", -a, 0, tilt);
        }
      }
    }
  });

  // ---- Monte-charge : gros cube vert avec portes coulissantes côté sud ----
  {
    const [x1, y1, x2, y2] = MC, cx = (X(x1) + X(x2)) / 2, cz = (Z(y1) + Z(y2)) / 2, w = X(x2) - X(x1), d = Z(y2) - Z(y1), h = 3.3, top = H - 1.2, MCT = "#1f7f86", MCD = "#17646a";
    box(cx, h / 2, cz, w, h, d, MCT);                                   // enceinte basse en tôle perforée turquoise
    box(cx, h + 0.04, cz, w + 0.12, 0.08, d + 0.12, MCD);
    box(cx, 0.05, cz, w + 0.1, 0.1, d + 0.1, MCD);
    // ossature métallique ouverte au-dessus : 4 poteaux, traverses et croisillons, jusqu'sous la verrière
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(cx + (sx * (w - 0.2)) / 2, (h + top) / 2, cz + (sz * (d - 0.2)) / 2, 0.2, top - h, 0.2, MCT));
    const lv = [h, h + (top - h) / 2, top];
    lv.forEach((y) => [-1, 1].forEach((s) => {
      box(cx, y, cz + (s * (d - 0.2)) / 2, w, 0.16, 0.12, MCT);
      box(cx + (s * (w - 0.2)) / 2, y, cz, 0.12, 0.16, d, MCT);
    }));
    for (let k = 0; k < 2; k++) {
      const y0 = lv[k], hb = lv[k + 1] - lv[k], ym = y0 + hb / 2;
      [-1, 1].forEach((s) => [-1, 1].forEach((g) => {
        box(cx, ym, cz + (s * (d - 0.2)) / 2, Math.hypot(w - 0.2, hb), 0.07, 0.07, "#8fb7bc", 0, 0, g * Math.atan2(hb, w - 0.2));
        box(cx + (s * (w - 0.2)) / 2, ym, cz, 0.07, 0.07, Math.hypot(d - 0.2, hb), "#8fb7bc", 0, g * Math.atan2(hb, d - 0.2), 0);
      }));
    }
    box(cx, 1.15, cz + d / 2 + 0.02, 1.7, 2.3, 0.04, "#b9c2c4");           // portes coulissantes inox
    box(cx, 1.15, cz + d / 2 + 0.05, 0.03, 2.3, 0.03, "#6d767a");
    box(cx + 1.2, 1.15, cz + d / 2 + 0.03, 0.12, 0.26, 0.04, "#f2c230");   // bouton d'appel
  }

  // ---- Tour d'escalier en acier peint (angle sud-est) ----
  {
    const [x1, y1, x2, y2] = TOWER, cx = (X(x1) + X(x2)) / 2, cz = (Z(y1) + Z(y2)) / 2, w = X(x2) - X(x1), d = Z(y2) - Z(y1), h = H1 - 0.12;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(cx + (sx * w) / 2, h / 2, cz + (sz * d) / 2, 0.2, h, 0.2, TEAL));
    for (let y = 0.2; y <= h; y += 1.2) {
      [-1, 1].forEach((s) => { box(cx, y, cz + (s * d) / 2, w, 0.14, 0.14, TEAL); box(cx + (s * w) / 2, y, cz, 0.14, 0.14, d, TEAL); });
    }
    [-1, 1].forEach((s) => {
      box(cx, h / 2, cz + (s * d) / 2, Math.hypot(w, h), 0.07, 0.07, "#8fb7bc", 0, 0, Math.atan2(h, w));
      box(cx + (s * w) / 2, h / 2, cz, 0.07, 0.07, Math.hypot(d, h), "#8fb7bc", Math.PI / 2, 0, Math.atan2(h, d));
    });
    box(cx, 1.1, cz - d / 2, w, 2.2, 0.05, "#1f6f78"); box(cx, 1.1, cz + d / 2, w, 2.2, 0.05, "#1f6f78"); // tôle perforée
    box(cx - w / 2, 1.1, cz, 0.05, 2.2, d, "#1f6f78");
  }
  // ---- Escaliers : volée pleine, palier, seconde volée à marches ajourées, plate-forme haute et passerelle vers la coursive ----
  // Le pied de l'escalier est du côté opposé à la flèche de la carte ; la plate-forme haute se trouve au pied (volée en U).
  STAIRS.forEach(({ r: [x1, y1, x2, y2], dir, side, wall, walk, out, straight }) => {
    const cx = (X(x1) + X(x2)) / 2, cz = (Z(y1) + Z(y2)) / 2, w = X(x2) - X(x1), len = Z(y2) - Z(y1);
    const half = w / 2, fw = half - 0.12, land = 1.0, run = len - land, n = 14, step = run / n, MID = UP / 2, rise = MID / n;
    const at = (v) => cz + dir * (v - len / 2); // v : distance depuis le pied
    const x1c = cx - (side * half) / 2, x2c = cx + (side * half) / 2; // volée 1, volée 2
    const slope = Math.atan2(MID, run), L = Math.hypot(run, MID);
    if (straight) { // volée droite jusqu'à la passerelle du premier étage
      // première volée, grand palier plat (sur la colonne), seconde volée jusqu'à la passerelle
      const { n1, n2, LD, HL } = ST, fw2 = w - 0.2, t = (len - LD) / (n1 + n2), r1 = HL / n1, r2 = (UP - HL) / n2, vL = n1 * t;
      const tread = (v, top, r) => {
        box(cx, top - 0.09, at(v - t / 2 + 0.02), fw2 - 0.1, r - 0.1, 0.04, "#6f716f");  // contremarche grise en retrait
        box(cx, top, at(v), fw2, 0.07, t * 1.05, "#bdb4a4");
        box(cx, top + 0.04, at(v - t / 2 + 0.07), fw2, 0.012, 0.05, "#2b2d2e");
      };
      for (let i = 0; i < n1; i++) tread((i + 0.5) * t, (i + 1) * r1, r1);
      for (let i = 0; i < n2; i++) tread(vL + LD + (i + 0.5) * t, HL + (i + 1) * r2, r2);
      box(cx, HL, at(vL + LD / 2), fw2, 0.07, LD + 0.05, "#bdb4a4");
      // gros limon en béton dessous + garde-corps ajouré de chaque côté
      const seg = (v0, v1, y0, y1) => {
        const l = v1 - v0, sl = Math.atan2(y1 - y0, l), Ls = Math.hypot(l, y1 - y0), vm = (v0 + v1) / 2, ym = (y0 + y1) / 2;
        box(cx, ym - 0.22, at(vm), fw2, 0.36, Ls, WHITE, 0, -dir * sl);
        [-1, 1].forEach((e) => {
          const sx = cx + e * (w / 2 - 0.06);
          [1.0, 0.7, 0.4].forEach((h) => box(sx, ym + h, at(vm), 0.05, 0.05, Ls, RAIL, 0, -dir * sl));
          box(sx, ym + 0.55, at(vm), 0.015, 0.45, Ls, "#3d8f98", 0, -dir * sl);
          const m = Math.max(1, Math.round(l / 1.4));
          for (let i = 0; i <= m; i++) { const q = i / m; box(sx, y0 + q * (y1 - y0) + 0.5, at(v0 + q * l), 0.055, 1.05, 0.055, RAIL); }
        });
      };
      seg(0, vL, 0, HL); seg(vL, vL + LD, HL, HL); seg(vL + LD, len, HL, UP);
      return;
    }
    for (let i = 0; i < n; i++) {
      box(x1c, (i + 1) * rise, at((i + 0.5) * step), fw, 0.07, step * 1.05, "#bdb4a4");
      box(x2c, MID + (i + 1) * rise, at(run - (i + 0.5) * step), fw, 0.07, step * 0.85, "#bdb4a4");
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
    // plate-forme haute (côté pied)
    const topV = -0.55;
    box(cx, UP - 0.16, at(topV), w, 0.32, 1.1, WHITE);
    if (!walk) { box(x2c, UP / 2, at(-0.55), 0.22, UP, 0.22, WHITE); return; }

    if (out) { // passerelle droite, dans le prolongement de la volée haute, jusqu'à la coursive
      const dist = Math.abs(Z(wall) - at(0)), Lb = dist - 2.3, vc = -(1.1 + Lb / 2), bw = 1.1, e0 = bw / 2 - 0.03;
      box(x2c, UP - 0.16, at(vc), bw, 0.32, Lb, WHITE);
      const p0 = x2c - side * e0, p1 = cx - side * (half - 0.03);
      [UP + 1.05, UP + 0.65, UP + 0.25].forEach((y) => {
        [-1, 1].forEach((e) => {
          box(x2c + e * e0, y, at(vc), 0.05, 0.05, Lb, RAIL);                          // côtés de la passerelle
          box(cx + e * (half - 0.03), y, at(-0.55), 0.05, 0.05, 1.1, RAIL);            // bords de la plate-forme
        });
        box((p0 + p1) / 2, y, at(-1.07), Math.abs(p1 - p0), 0.05, 0.05, RAIL);         // bord extérieur de la plate-forme
        box(x1c, y, at(-0.03), half, 0.05, 0.05, RAIL);                                // bord côté première volée
      });
      for (let v = -1.07; v >= -(1.1 + Lb) - 0.01; v -= 1.1)
        [-1, 1].forEach((e) => box(x2c + e * e0, UP + 0.5, at(v), 0.055, 1.1, 0.055, RAIL));
      box(x2c + e0, UP + 0.5, at(-(1.1 + Lb)), 0.055, 1.1, 0.055, RAIL); box(x2c - e0, UP + 0.5, at(-(1.1 + Lb)), 0.055, 1.1, 0.055, RAIL);
      [-1, 1].forEach((e) => [-1.07, -0.03].forEach((v) => box(cx + e * (half - 0.03), UP + 0.5, at(v), 0.055, 1.1, 0.055, RAIL)));
      box(x2c, UP / 2, at(-0.55), 0.22, UP, 0.22, WHITE);
      return;
    }

    // passerelle le long de l'escalier jusqu'au mur
    const toWall = Math.abs(Z(wall) - at(0)) - 1.2, bx = cx + side * (half + 0.55);
    box(bx, UP - 0.16, at((toWall - 1.1) / 2), 1.1, 0.32, toWall + 1.1, WHITE);
    [UP + 1.05, UP + 0.65, UP + 0.25].forEach((y) => {
      box(bx + side * 0.52, y, at((toWall - 1.1) / 2), 0.05, 0.05, toWall + 1.1, RAIL);
      box(cx + side * 0.55, y, at(-1.07), w + 1.1, 0.05, 0.05, RAIL);
    });
    for (let v = -1.07; v <= toWall; v += 1.1) box(bx + side * 0.52, UP + 0.5, at(v), 0.055, 1.1, 0.055, RAIL);
    [-half, 0, half, half + 1.07].forEach((dx) => box(cx + side * dx, UP + 0.5, at(-1.07), 0.055, 1.1, 0.055, RAIL));
    box(x2c, UP / 2, at(-0.55), 0.22, UP, 0.22, WHITE);
  });

  // ---- Mobilier d'après les photos ([x, y] carte, rotation en degrés) ----
  // Convention : dans le repère local d'un meuble, la face avant est du côté +z.
  // rotation 0 -> face au sud, 90 -> face à l'est, 180 -> face au nord, -90 -> face à l'ouest.
  const furniture = []; // emprises pour les collisions : [x px, y px, largeur m, profondeur m]
  const item = (px, py, deg, w, d, draw) => {
    draw(local(X(px), Z(py), (deg * Math.PI) / 180));
    const swap = Math.abs(deg % 180) === 90;
    furniture.push([px, py, swap ? d : w, swap ? w : d]);
  };
  // grand tabouret (assise bois, pieds blancs, repose-pieds)
  const stool = (g, x, z) => {
    g("c", x, 0.74, z, 0.34, 0.05, 0.34, "#d9b98a");
    [[-0.11, -0.11], [0.11, -0.11], [-0.11, 0.11], [0.11, 0.11]].forEach(([a, b]) => g("c", x + a, 0.36, z + b, 0.025, 0.72, 0.025, "#f2f2f0"));
    g("c", x, 0.3, z, 0.26, 0.015, 0.26, "#f2f2f0");
  };
  // table haute étroite contre la vitre (plateau côté mur = -z) et deux grands tabourets en face (+z)
  const highTable = (g) => {
    g("b", 0, 1.0, 0, 1.6, 0.04, 0.45, "#d9b98a");
    [-0.72, 0.72].forEach((x) => [-0.17, 0.17].forEach((z) => g("b", x, 0.5, z, 0.04, 1.0, 0.04, "#f2f2f0")));
    [-0.72, 0.72].forEach((x) => g("b", x, 0.2, 0, 0.03, 0.03, 0.34, "#f2f2f0"));
    [-0.4, 0.4].forEach((x) => stool(g, x, 0.62));
  };
  // tables rondes vertes et chaises de jardin vertes à dossier canné (cafétéria)
  const roundTable = (g) => {
    g("c", 0, 0.74, 0, 1.15, 0.04, 1.15, "#1f4a3a");
    g("c", 0, 0.37, 0, 0.08, 0.74, 0.08, "#1b3d30"); g("c", 0, 0.02, 0, 0.6, 0.04, 0.6, "#1b3d30");
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4, cx = Math.cos(a) * 0.88, cz = Math.sin(a) * 0.88, ry = -a - Math.PI / 2;
      g("b", cx, 0.45, cz, 0.46, 0.05, 0.46, "#23503f", ry);
      g("b", cx + Math.cos(a) * 0.22, 0.75, cz + Math.sin(a) * 0.22, 0.46, 0.55, 0.05, "#d9c9a8", ry);
      [-0.19, 0.19].forEach((s) => [-0.19, 0.19].forEach((t) => g("c", cx + s * Math.cos(ry) - t * Math.sin(ry), 0.22, cz - s * Math.sin(ry) - t * Math.cos(ry), 0.04, 0.44, 0.04, "#23503f")));
    }
  };
  // ---- Coins repas : table grise à pieds chromés, fauteuils coques violets, verts et gris (d'après photos) ----
  // Formes sur mesure : listes de triangles réutilisées par tous les meubles (repère local, avant = +z)
  const MESHES = {};
  // solide convexe reliant deux contours de même nombre de points (dessous / dessus), faces vers l'extérieur
  const solid = (out, lo, hi) => {
    const n = lo.length, tris = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tris.push([lo[i], lo[j], hi[j]], [lo[i], hi[j], hi[i]]); }
    for (let i = 1; i < n - 1; i++) tris.push([lo[0], lo[i + 1], lo[i]], [hi[0], hi[i], hi[i + 1]]);
    const vol = tris.reduce((v, [a, b, c]) => v + a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]), 0);
    tris.forEach(([a, b, c]) => out.push(...a, ...(vol < 0 ? c : b), ...(vol < 0 ? b : c)));
  };
  const arc = (cx, cz, r, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  });
  // rectangle arrondi en plan : demi-largeur hw, de z0 (arrière, rayon rb) à z1 (avant, rayon rf)
  const rounded = (hw, z0, z1, rb, rf, y) => [
    ...arc(hw - rf, z1 - rf, rf, Math.PI / 2, 0), ...arc(hw - rb, z0 + rb, rb, 0, -Math.PI / 2),
    ...arc(-hw + rb, z0 + rb, rb, -Math.PI / 2, -Math.PI), ...arc(-hw + rf, z1 - rf, rf, Math.PI, Math.PI / 2),
  ].map(([x, z]) => [x, y, z]);
  // fauteuil coque de demi-largeur a : socle galbé, joues avant pleines, dossier en U ajouré
  const shellMesh = (a) => {
    const out = [], T0 = 0.05;
    solid(out, rounded(a, -0.31, 0.31, 0.14, 0.03, 0), rounded(a - 0.01, -0.25, 0.305, 0.12, 0.03, 0.25));
    solid(out, rounded(a - 0.01, -0.25, 0.305, 0.12, 0.03, 0.25), rounded(a - 0.005, -0.275, 0.305, 0.13, 0.03, 0.44));
    // joues : de l'assise à l'accoudoir, coin avant arrondi (la fente latérale reste ouverte derrière elles)
    const cheek = [[0.11, 0.43], [0.31, 0.43], ...arc(0.235, 0.655, 0.075, 0, Math.PI / 2), [0.11, 0.73]];
    [[-a, -a + T0], [a - T0, a]].forEach(([x0, x1]) => solid(out, cheek.map(([z, y]) => [x0, y, z]), cheek.map(([z, y]) => [x1, y, z])));
    // bandeau accoudoirs + dossier : contour extérieur et intérieur découpés en segments
    const path = (hw, zb, r) => [[hw, 0.12], ...arc(hw - r, zb + r, r, 0, -Math.PI / 2, 7), ...arc(-hw + r, zb + r, r, -Math.PI / 2, -Math.PI, 7), [-hw, 0.12]];
    const oLo = path(a, -0.3, 0.15), iLo = path(a - T0, -0.3 + T0, 0.11);
    const oHi = path(a + 0.008, -0.325, 0.16), iHi = path(a - T0 + 0.008, -0.325 + T0, 0.12);
    const at = (p, y) => [p[0], y, p[1]];
    for (let i = 0; i < oLo.length - 1; i++)
      solid(out, [at(oLo[i], 0.56), at(oLo[i + 1], 0.56), at(iLo[i + 1], 0.56), at(iLo[i], 0.56)],
                 [at(oHi[i], 0.73), at(oHi[i + 1], 0.73), at(iHi[i + 1], 0.73), at(iHi[i], 0.73)]);
    return out;
  };
  MESHES.chair = shellMesh(0.33);
  MESHES.sofa = shellMesh(0.62);
  MESHES.top = []; // plateau 1,15 x 0,72 m à coins adoucis
  solid(MESHES.top, rounded(0.575, -0.36, 0.36, 0.035, 0.035, 0.715), rounded(0.575, -0.36, 0.36, 0.035, 0.035, 0.76));
  MESHES.foot = []; // patin chromé : deux branches effilées posées au sol
  [-1, 1].forEach((e) => solid(MESHES.foot,
    [[-0.045, 0, 0], [0.045, 0, 0], [0.028, 0, e * 0.3], [-0.028, 0, e * 0.3]],
    [[-0.035, 0.07, 0], [0.035, 0.07, 0], [0.022, 0.03, e * 0.3], [-0.022, 0.03, e * 0.3]]));

  const PLUM = "#7d2b76", LIME = "#a3b51f", SLATE = "#4b5257";
  const SEAM = { [PLUM]: "#5e1f59", [LIME]: "#7e8c16", [SLATE]: "#34393d" }; // rainure au dos
  const table = (g) => {
    g("top", 0, 0, 0, 1, 1, 1, "#b7bcbd");
    g("b", 0, 0.705, 0, 0.82, 0.025, 0.05, "#c9ced3");                       // traverse sous le plateau
    [-0.38, 0.38].forEach((x) => {
      g("c", x, 0.37, 0, 0.065, 0.68, 0.065, "#c9ced3");
      g("c", x, 0.05, 0, 0.12, 0.1, 0.12, "#aeb4ba");
      g("foot", x, 0, 0, 1, 1, 1, "#aeb4ba");
    });
  };
  const seat = (mesh, c) => (g) => {
    g(mesh, 0, 0, 0, 1, 1, 1, c);
    g("b", 0, 0.645, -0.317, 0.012, 0.172, 0.006, SEAM[c], 0, -0.14);
    g("b", 0, 0.125, -0.283, 0.012, 0.27, 0.006, SEAM[c], 0, 0.235);
  };
  // groupe centré en (cx, cz) mètres ; sièges : [dx, dz, rotation en degrés, couleur, "sofa" éventuel]
  // chaque meuble a sa propre emprise de collision : on peut circuler entre les sièges
  const dining = (cx, cz, seats) => {
    const put = (x, z, deg, w, d, draw) => item(PX(x), PY(z), deg, w, d, draw);
    put(cx, cz, 0, 1.15, 0.72, table);
    seats.forEach(([dx, dz, deg, c, kind = "chair"]) => put(cx + dx, cz + dz, deg, kind === "sofa" ? 1.24 : 0.66, 0.62, seat(kind, c)));
  };

  // grandes poubelles grises à porte rouge, avec un micro-ondes dans la niche du haut (devant Pelv'House)
  const bigBin = (g) => {
    g("b", 0, 0.68, 0, 0.62, 1.36, 0.5, "#8d9195");
    g("b", 0, 0.34, 0.255, 0.5, 0.62, 0.02, "#c9242b"); g("b", 0, 0.9, 0.255, 0.5, 0.2, 0.02, "#c9242b");
    g("b", -0.2, 0.42, 0.275, 0.025, 0.2, 0.03, "#c9cdd1");                      // poignée inox
    g("b", 0, 1.17, 0.256, 0.5, 0.3, 0.01, "#1c1e21");                            // niche
    g("b", 0, 1.15, 0.17, 0.42, 0.22, 0.26, "#8d9195");                           // micro-ondes
    g("b", -0.05, 1.15, 0.302, 0.27, 0.16, 0.01, "#14161a");                      // porte vitrée
    g("b", 0.15, 1.15, 0.302, 0.07, 0.16, 0.01, "#5d6368");                       // commandes
  };
  // poubelles de tri (noire = déchets, jaune = recyclage)
  const sortBin = (c) => (g) => {
    g("b", 0, 0.375, 0, 0.46, 0.75, 0.4, "#a3a5a7");
    g("b", 0, 0.76, 0, 0.4, 0.03, 0.3, "#2a2c2f");                                // dessus
    g("b", 0, 0.5, 0.205, 0.36, 0.5, 0.012, c);                                   // face colorée
    g("b", 0, 0.25, 0.212, 0.3, 0.2, 0.01, "#202225");                            // fenêtre du bas
    g("b", 0, 0.52, 0.212, 0.3, 0.2, 0.01, "#202225");                            // fenêtre du haut
    [-0.13, 0.13].forEach((x) => g("b", x, 0.68, 0.212, 0.06, 0.06, 0.01, "#c9242b")); // pictos de danger
  };
  // table haute blanche à plateau bois clair, avec trois chaises retournées posées dessus (pieds en l'air)
  const chairTable = (g) => {
    g("b", 0, 1.0, 0, 1.6, 0.04, 0.45, "#e2c9a0");
    [-0.72, 0.72].forEach((x) => [-0.17, 0.17].forEach((z) => g("c", x, 0.5, z, 0.04, 1.0, 0.04, "#f2f2f0")));
    [-0.72, 0.72].forEach((x) => g("b", x, 0.2, 0, 0.03, 0.03, 0.34, "#f2f2f0"));
    [-0.52, 0, 0.52].forEach((x) => {
      g("b", x, 1.06, 0.02, 0.38, 0.03, 0.36, "#e0bd8c");                         // assise en bois
      g("b", x, 1.18, -0.2, 0.38, 0.24, 0.03, "#e0bd8c", 0, -0.15);               // dossier, côté vitre
      [[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.17], [0.16, 0.17]].forEach(([a, b]) =>
        g("c", x + a * 1.1, 1.5, 0.02 + b * 1.1, 0.025, 0.88, 0.025, "#f2f2f0", 0, -b * 0.12, a * 0.12));
      g("b", x, 1.85, 0.02, 0.36, 0.02, 0.02, "#f2f2f0");                         // barre entre les pieds
    });
  };
  const vendingMachine = (g) => {
    g("b", 0, 0.98, 0, 1.05, 1.96, 0.8, "#2c3036");
    g("b", -0.13, 1.18, 0.41, 0.62, 1.3, 0.02, "#e9f2f4");
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++)
      g("c", -0.37 + j * 0.12, 0.68 + i * 0.25, 0.43, 0.07, 0.16, 0.07, ["#c8372d", "#2d6fb0", "#e3a72f", "#3a8c4a", "#7a4a8a"][(i + j) % 5]);
    g("b", 0.35, 1.2, 0.41, 0.2, 0.5, 0.02, "#555c66");
    g("b", 0, 0.3, 0.41, 0.7, 0.18, 0.02, "#111317");
  };
  const coffeeMachine = (g) => { // borne à café / snacking avec écran tactile
    g("b", 0, 0.9, 0, 0.7, 1.8, 0.6, "#2a2d33");
    g("b", 0, 1.3, 0.31, 0.5, 0.5, 0.01, "#e8f0f2");
    g("b", 0, 1.3, 0.32, 0.44, 0.44, 0.01, "#f08a2c");
    g("b", 0, 0.7, 0.31, 0.4, 0.14, 0.01, "#111317");
    g("b", 0.22, 1.0, 0.31, 0.1, 0.2, 0.01, "#c9242b");
  };
  const picard = (g) => { // grand distributeur noir « le Snack Bar »
    g("b", 0, 1.0, 0, 1.45, 2.0, 0.85, "#16181c");
    g("b", 0, 1.35, 0.43, 1.0, 0.4, 0.01, "#2a2e36");
    g("b", -0.35, 1.0, 0.43, 0.4, 0.2, 0.01, "#d9dbe0");
    g("b", 0.4, 0.55, 0.43, 0.4, 0.5, 0.01, "#0c0d0f");
  };
  const trashBin = (g) => { g("b", 0, 0.5, 0, 0.4, 1.0, 0.35, "#1c1e21"); g("b", 0, 0.95, 0.18, 0.28, 0.1, 0.01, "#08090a"); };
  const robotArm = (g) => { // bras robotisé orange sur sa base
    g("b", 0, 0.1, 0, 0.9, 0.2, 0.6, "#8a6a40");
    g("c", 0, 0.3, 0, 0.7, 0.3, 0.7, "#3a3a3d");
    g("c", 0, 0.8, 0, 0.35, 0.7, 0.35, "#e0661c");
    g("b", 0, 1.35, 0, 0.3, 0.5, 0.3, "#e0661c", 0, 0, 0.5);
    g("c", 0.35, 1.7, 0, 0.26, 0.5, 0.26, "#e0661c", 0, 0, Math.PI / 2 - 0.5);
    g("c", 0.8, 1.55, 0, 0.18, 0.32, 0.18, "#b9bfc4", 0, 0, -0.6);
  };
  const hallNpcBin = (g) => { g("b", 0, 0.5, 0, 0.55, 1.0, 0.42, "#2b2d30"); g("b", 0, 0.8, 0.23, 0.32, 0.18, 0.01, "#222"); };

  // cafétéria : tables rondes dans l'atrium (le carré de l'escalier et du monte-charge reste libre)
  [[322, 262], [393, 262], [402, 365], [252, 345]].forEach(([px, py]) => item(px, py, 0, 2.7, 2.7, roundTable));
  // trois tables hautes contre la vitre de Bx30, avec deux grands tabourets chacune (face à l'est)
  [525, 548, 571].forEach((py) => item(211.6, py, 90, 1.6, 1.4, highTable));
  // 4 coins repas (emplacements entourés en rouge sur la capture)
  // entre le monte-charge et le palmier : banquette grise côté monte-charge
  dining(-2.55, 8.6, [[0, 0.72, 180, SLATE, "sofa"], [-0.3, -0.7, 8, LIME], [0.33, -0.72, -10, PLUM], [0.96, 0.05, -90, LIME]]);
  // derrière le palmier : fauteuils violets
  dining(-3.35, 1.05, [[-0.36, -0.7, 4, PLUM], [0.38, -0.72, -8, PLUM], [-0.36, 0.71, 176, PLUM], [0.37, 0.69, 188, PLUM], [-0.95, 0.02, 90, PLUM]]);
  // seconde rangée : derrière la colonne du grand escalier (au nord du bras robot), un peu à l'est, l'un derrière l'autre
  dining(3.3, 6.45, [[-0.95, 0, 90, PLUM], [0.95, 0.03, -92, PLUM], [0.02, -0.71, 5, SLATE], [-0.03, 0.7, 180, SLATE]]);
  dining(3.3, 3.95, [[-0.36, -0.7, -6, LIME], [0.37, -0.71, 7, SLATE], [-0.35, 0.71, 184, PLUM], [0.36, 0.7, 171, LIME]]);
  // bras robotisé : sous la volée haute de l'escalier
  item(349, 554, 180, 1.0, 0.8, robotArm);   // devant la colonne (côté sud), sous la 1re volée / le palier
  // distributeurs contre le mur sud du hall (y = 716), tournés vers le nord, en face de l'escalier
  item(410, 710.5, 180, 1.1, 0.8, vendingMachine);
  item(395.5, 711.5, 180, 0.7, 0.6, coffeeMachine);
  item(383, 712, 180, 0.4, 0.35, trashBin);
  item(362, 710.5, 180, 1.5, 0.85, picard);
  // casiers (dessinés dans app.js) : simple obstacle sur le rectangle bleu, côté sud du mur y = 716
  item(395, 721, 0, 4.9, 0.5, () => {});
  // Pelv'House, côté atrium, le long de la vitre (en partant de la porte vers le sud) :
  // deux grosses poubelles à micro-ondes, deux poubelles de tri (noire, jaune), puis la table haute aux chaises retournées
  [546, 554].forEach((py) => item(422.8, py, -90, 0.62, 0.5, bigBin));
  item(423.2, 563, -90, 0.46, 0.4, sortBin("#1b1c1e"));
  item(423.2, 570, -90, 0.46, 0.4, sortBin("#e2a61c"));
  item(423, 585, -90, 1.6, 0.45, chairTable);
  // bureau d'accueil du secrétariat (dessiné dans app.js) : simple obstacle
  item(300, 168, 0, 4.2, 1.2, () => {});
  // poubelles à côté de la porte de l'amphi
  item(211.5, 488, 90, 0.55, 0.42, hallNpcBin);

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
  STAIRS.forEach(({ r, block }) => { const [x1, y1, x2, y2] = block || r; solidRect((x1 + x2) / 2, (y1 + y2) / 2, X(x2) - X(x1), Z(y2) - Z(y1)); });
  solidRect((MC[0] + MC[2]) / 2, (MC[1] + MC[3]) / 2, X(MC[2]) - X(MC[0]), Z(MC[3]) - Z(MC[1]));
  solidRect((TOWER[0] + TOWER[2]) / 2, (TOWER[1] + TOWER[3]) / 2, X(TOWER[2]) - X(TOWER[0]), Z(TOWER[3]) - Z(TOWER[1]));
  TREES.forEach((t) => solidRect(t.x, t.y, t.w + 0.1, t.d + 0.1));
  COLUMNS.forEach(([x, y]) => seg(x, y, x, y, 0.3));
  BCOLS.forEach(([x, y]) => seg(x, y, x, y, 0.3));
  furniture.forEach((f) => solidRect(...f));

  function push(p) {
    for (let pass = 0; pass < 3; pass++)
      for (const [ax, az, bx, bz, t] of solids) {
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        const u = l2 ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / l2)) : 0;
        const ex = p.x - ax - dx * u, ez = p.z - az - dz * u, dist = Math.hypot(ex, ez), min = R + t;
        if (dist < min && dist > 1e-6) { p.x += (ex / dist) * (min - dist); p.z += (ez / dist) * (min - dist); }
      }
  }
  // Déplacement de « from » vers « to » en glissant le long des murs (par petits pas)
  function collide(from, to) {
    const dx = to.x - from.x, dz = to.z - from.z;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    const p = { x: from.x, z: from.z, y: 0 };
    for (let i = 0; i < n; i++) { p.x += dx / n; p.z += dz / n; push(p); }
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
  const leaves = [];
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

  // ---- Sol du Hall B : carrelage rose à joints, bandes crème (photos), sol vert dans les salles ----
  function paintFloor(g, W, Hh) {
    const sx = W / SIZE[0], sz = Hh / SIZE[1];
    const u = (px) => (X(px) + SIZE[0] / 2) * sx, v = (py) => (Z(py) + SIZE[1] / 2) * sz;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = "#b98f89"; g.fillRect(0, 0, W, Hh);
    ["#ad837d", "#c49b94", "#a77d77"].forEach((c) => {
      g.fillStyle = c;
      for (let i = 0; i < 9000; i++) g.fillRect(rnd() * W, rnd() * Hh, 5, 5);
    });
    g.strokeStyle = "#9c746e"; g.lineWidth = 1.5;
    for (let x = 0; x < W; x += 0.3 * sx) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); }
    for (let y = 0; y < Hh; y += 0.3 * sz) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const band = (pts, wm = 0.3) => { // bande de carreaux crème
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(u(x), v(y)) : g.moveTo(u(x), v(y))));
      g.setLineDash([]); g.strokeStyle = "#eadfd2"; g.lineWidth = wm * sx; g.stroke();
      g.strokeStyle = "#cdbfae"; g.lineWidth = 1.5; g.setLineDash([0.3 * sx - 1.5, 1.5]); g.stroke(); g.setLineDash([]);
    };
    band(rect(228, 214, 410, 702)); band(rect(240, 228, 398, 688));
    band([[320, 200], [320, 715]], 0.3); band([[232, 458], [408, 458]], 0.3);
    band([[20, 125], [212, 125]]); band([[437, 205], [631, 205]]); band([[439, 666], [631, 666]]);
    ROOMS.forEach((p) => { // sol vert dans les salles
      g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(u(x), v(y)) : g.moveTo(u(x), v(y))));
      g.fillStyle = "#527c66"; g.fill();
    });
  }

  // Panneau vertical « AMPHI » à côté de la porte grise de Bx30 : [x, y, normale x, normale y]
  const SIGNS = [[207, 494, 1, 0]];

  // Impose à rooms.json les dimensions, le point d'arrivée et les portes du hall B
  const r2 = (v) => Math.round(v * 100) / 100;
  const to = (id, x, z, rotation, width, link, gate) =>
    ({ to: id, position: [r2(x), 1.4, r2(z)], rotation, width, ...(link && { link }), ...(gate && { gate }) });
  function layout(data) {
    data.rooms.forEach((r) => {
      if (r.id === "hall-b")
        Object.assign(r, {
          size: SIZE.map(r2), height: H, spawn: [r2(X(320)), 0, r2(Z(420))],
          doors: [
            to("hall-a", X(X0) + 0.04, Z(408), 90, 3.4),
            { ...to("salle-info", X(190.5), Z(716), 180, 1.55, null, "codeOk"), spawnDist: 1.1 },
            { ...to("secretariat", X(303), Z(193), 0, 1.67), spawnDist: 1.1 },
          ],
        });
    });
    return data;
  }

  const sets = { hall };
  const HallB = { KX, KY, X, Z, PX, PY, SIZE, H, UP, BR, DOORS, LABELS, ROOMS, TREES, MC, COLUMNS, sets, boxes: hall, meshes: MESHES, leaves, solids, collide, blocked, paintFloor, layout, SIGNS };

  // ---- Composants A-Frame ----
  if (root.AFRAME) {
    // Les primitives d'une même couleur sont fusionnées : peu d'appels de rendu (important sur Quest)
    AFRAME.registerComponent("hallb-geo", {
      schema: { default: "hall" },
      init() {
        const units = {
          b: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
          c: new THREE.CylinderGeometry(0.5, 0.5, 1, 14).toNonIndexed(),
          s: new THREE.SphereGeometry(0.5, 16, 12).toNonIndexed(),
        };
        Object.entries(MESHES).forEach(([name, pts]) => {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
          geo.computeVertexNormals(); // non indexé : faces nettes
          units[name] = geo;
        });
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
    AFRAME.registerComponent("hallb-doors", {
      init() {
        const knob = new THREE.MeshLambertMaterial({ color: "#d0d0d0" });
        const glass = new THREE.MeshLambertMaterial({ color: "#c4d6d4" });
        const frame = new THREE.MeshLambertMaterial({ color: WOOD });
        this.items = leaves.filter((l) => !l.hidden).map((l) => {
          const pivot = new THREE.Group();
          pivot.position.set(l.x, 0, l.z);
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
        const who = [{ x: this.p.x, z: this.p.z }];
        document.querySelectorAll(".avatar").forEach((a) => who.push(a.object3D.position));
        const k = Math.min(1, dt / 180);
        this.items.forEach((it) => {
          if (!it.l.auto) return;
          const near = who.some((p) => Math.hypot(p.x - it.l.cx, p.z - it.l.cz) < 1.8);
          it.t += ((near ? 1 : 0) - it.t) * k;
          it.pivot.rotation.y = it.l.closed + it.l.delta * it.t;
        });
      },
    });
  }

  root.HallB = HallB;
  if (typeof module !== "undefined") module.exports = HallB;
})(typeof window !== "undefined" ? window : globalThis);