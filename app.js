// Client : construit la salle demandée (?room=id), gère avatars, voix, portes, menu,
// et le scénario de la journée (vidéo, PNJ, QCM, code, indice, tutoriel, écran, Genially, hyperplanning, affiche).
(async function () {
  const params = new URLSearchParams(location.search);
  const fetchJSON = (u) => fetch(u).then((r) => r.json());
  // Semaine et jour : ?week=1&day=lundi (semaine 1), ?day=2 (semaine 2, ancien format conservé)
  const rawDay = (params.get("day") || "").toLowerCase();
  const week = ((params.get("week") || (/^\d+$/.test(rawDay) ? rawDay : "")) || "1").replace(/\D/g, "") || "1";
  const W1 = { lundi: "/scenario-s1-lundi.json", mardi: "/scenario-s1-mardi.json" }; // jours de la semaine 1 déjà écrits
  const weekday = week === "1" ? (/^[a-z]+$/.test(rawDay) ? rawDay : "lundi") : "";
  const newDay = week === "1" && !!W1[weekday];
  const scFile = week === "1" ? W1[weekday] || "/scenario.json" : `/scenario-s${week}.json`;
  // Clé de progression : une par jour (le mercredi garde l'ancienne clé)
  const SKEY = week === "1" ? (newDay ? `vr-proto-state-s1-${weekday}` : "vr-proto-state") : `vr-proto-state-s${week}`;
  const TKEY = `vr-tuto-s${week}`; // tutoriel : fait une seule fois pour toute la semaine
  window.VR_DAY = { week, weekday, skey: SKEY, qkey: `vr-qcm-${week}` }; // lu par suivi.js
  const dayQs = week === "1" ? `&week=1&day=${weekday}` : `&day=${week}`;

  // Salles propres à certaines semaines (champ "days" de rooms.json) ou à certains jours de la semaine 1 ("weekdays")
  const forDay = (d) => {
    d.rooms = d.rooms.filter((r) => (!r.days || r.days.includes(week)) && (!r.weekdays || (week === "1" && r.weekdays.includes(weekday))));
    const ids = new Set(d.rooms.map((r) => r.id));
    d.rooms.forEach((r) => { r.doors = r.doors.filter((x) => ids.has(x.to)); });
    return d;
  };
  // Semaine 1, lundi/mardi : on arrive dans l'entrée du bâtiment (hall B, derrière les portes, près des casiers)
  const r2 = (v) => Math.round(v * 100) / 100;
  const week1Layout = (d) => {
    if (!newDay || !window.HallB) return d;
    const HBx = window.HallB, hb = d.rooms.find((r) => r.id === "hall-b");
    if (hb) {
      hb.spawn = [r2(HBx.X(330)), 0, r2(HBx.Z(770))];
      // porte de l'amphi BX30 (mur est de la salle, côté atrium)
      hb.doors.push({ to: "bx30", position: [r2(HBx.X(207) + 0.04), 1.4, r2(HBx.Z(472))], rotation: 90, width: 1.5, spawnDist: 2.4 });
    }
    return d;
  };
  const fetchRooms = () => fetchJSON("/api/rooms").then(window.HallA.layout).then(window.HallB.layout).then(week1Layout).then(forDay);
  // Adresse de navigation : conserve la semaine et le jour
  const nav = (id, fromRoom, extra = "") => `?room=${id}${fromRoom ? `&from=${fromRoom}` : ""}${dayQs}${extra}`;

  let data = await fetchRooms();
  const [sc, qcm] = await Promise.all([fetchJSON(scFile), fetchJSON("/qcm.json")]);
  if (typeof sc.tutorial === "string") sc.tutorial = await fetchJSON(sc.tutorial); // tutoriel partagé entre les jours
  const tuto = sc.tutorial || null;
  const byId = () => Object.fromEntries(data.rooms.map((r) => [r.id, r]));

  // ---- Progression (locale au navigateur pour ce prototype) ----
  const state = Object.assign(
    { videoDone: false, npcDone: false, qcmPassed: false, codeOk: false, photoFound: false, missionDone: false, qrOk: false },
    sc.initialState || {},
    (() => { try { return JSON.parse(localStorage.getItem(SKEY) || "{}"); } catch (e) { return {}; } })()
  );
  const save = () => localStorage.setItem(SKEY, JSON.stringify(state));
  if (tuto && localStorage.getItem(TKEY) === "1") state.tutoDone = true;
  const needTuto = () => !!tuto && !state.tutoDone;

  const dayStart = sc.startRoom || data.default; // salle de départ de la journée
  const start = needTuto() ? tuto.room : dayStart; // tant que le tutoriel n'est pas fait, on commence dedans
  const roomId = params.get("room") || start;
  const room = byId()[roomId] || byId()[start] || data.rooms[0];
  const solo = !!room.solo; // salle individuelle : pas de réseau (tutoriel)

  const gates = { videoDone: () => state.videoDone, codeOk: () => state.codeOk, qrOk: () => state.qrOk, tutoDone: () => !!state.tutoDone };
  const roomGate = {};
  data.rooms.forEach((r) => r.doors.forEach((d) => { if (d.gate) roomGate[d.to] = d.gate; }));
  const isUnlocked = (id) => !(sc.lockedRooms || []).includes(id) && (!roomGate[id] || gates[roomGate[id]]());

  // ---- QR code scanné : /qr/<jeton> redirige ici avec ?qr=<jeton>, validé par le serveur ----
  let qrResult = null; // "ok" | "again" | "invalid"
  const qrToken = params.get("qr");
  if (qrToken) {
    try {
      const r = await fetch(`/api/qr/${encodeURIComponent(qrToken)}`).then((x) => x.json());
      if (r.ok && String(r.day) === week) {
        qrResult = state[r.unlock] ? "again" : "ok";
        state[r.unlock] = true; save();
      } else qrResult = "invalid";
    } catch (e) { qrResult = "invalid"; }
    params.delete("qr");
    history.replaceState(null, "", `${location.pathname}?${params}`); // le jeton ne reste pas dans l'adresse
  }

  // Tutoriel pas encore fait : retour au tutoriel
  if (needTuto() && room.id !== start) { location.search = nav(start); return; }

  // Salle verrouillée (accès direct par l'URL) -> retour à la salle de départ
  if (!isUnlocked(room.id) && room.id !== start) { location.search = nav(start); return; }

  // Salle pleine -> retour à la salle de départ
  if (room.id !== start && room.id !== dayStart && room.count >= room.capacity) {
    alert(`${room.name} est complète.`);
    location.search = nav(start);
    return;
  }

  // ---- Pseudo et couleur (mémorisés localement) ----
  let name = localStorage.getItem("vr-name");
  if (!name) {
    name = (prompt("Votre pseudo ?") || "Invité").slice(0, 20);
    localStorage.setItem("vr-name", name);
  }
  let color = localStorage.getItem("vr-color");
  if (!color) {
    color = `hsl(${Math.floor(Math.random() * 360)}, 70%, 55%)`;
    localStorage.setItem("vr-color", color);
  }

  // ---- Utilitaires ----
  const shuffle = (a) => {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  };
  const el = (tag, attrs, parent) => {
    const e = document.createElement(tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/\n/g, "&#10;");
  // Attributs d'un texte écrit dans une chaîne HTML (le texte passe par data-text pour éviter ; et : )
  const ut = (text, o = {}) =>
    `utext="${Object.entries(o).map(([k, v]) => `${k}: ${v}`).join("; ")}" data-text="${esc(text)}"`;
  // Texte créé en JavaScript
  const txt = (parent, value, o = {}) => {
    const { x = 0, y = 0, z = 0.01, ...p } = o;
    const e = document.createElement("a-entity");
    e.setAttribute("utext", Object.assign({ value }, p));
    e.setAttribute("position", `${x} ${y} ${z}`);
    parent.appendChild(e);
    return e;
  };

  // Texture de carrelage générée (pas de fichier à fournir)
  function tileURL(base) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
    g.strokeStyle = "rgba(0,0,0,0.20)"; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128);
    return c.toDataURL();
  }

  // ---- Salle informatique : collisions relevées sur salle-info.glb (7 m × 10 m, centré sur l'origine) ----
  // Boîtes [centre x, centre z, demi-longueur x, demi-longueur z, angle] : l'axe local x est (cos a, sin a) dans le plan x-z.
  // Murs : l'épaisseur est pleine, y compris à l'emplacement des portes (on en sort par le clic sur la porte, pas à pied).
  const SALLE_INFO_BOXES = (() => {
    const WALLS = [
      [-3.575, 0, 0.075, 5, 0], [3.575, -1.605, 0.075, 3.5, 0], [-1.062, 5, 2.5, 0.075, 0], [0, -5, 3.5, 0.075, 0],
      [2.455, 3.462, 2.25, 0.075, -0.9599], // mur en biais de l'angle sud-est
    ];
    // 13 tables (plateau 0.9 × 1.7 m) et 15 chaises (0.42 × 0.42 m) : positions [x, z]
    const TABLES = [[1.27, -4.034], [1.27, -2.297], [1.27, -0.558], [1.27, 1.167], [0.346, -2.279], [0.345, -4.021], [0.346, -0.555], [0.346, 1.157],
      [-2.997, -4.038], [-2.997, -2.501], [-2.997, -0.966], [-2.997, 0.578], [-2.997, 2.114]];
    const CHAIRS = [[-0.158, 1.492], [-0.158, 0.704], [-0.158, -0.572], [-0.158, -2.264], [-0.158, -4.04], [1.894, -4.04], [1.894, -2.391], [1.894, -0.623],
      [1.894, 0.783], [1.894, 1.538], [-2.405, -4.04], [-2.405, -2.586], [-2.405, -1.014], [-2.405, 0.604], [-2.405, 2.037]];
    return [
      ...WALLS,
      ...TABLES.map(([x, z]) => [x, z, 0.45, 0.85, 0]),
      ...CHAIRS.map(([x, z]) => [x, z, 0.21, 0.21, 0]),
    ];
  })();

  // Collisions génériques d'une salle modélisée en GLB : liste de boîtes [cx, cz, demi-x, demi-z, angle (rad, facultatif)]
  const makeCollider = (list) => {
    const R = 0.28; // rayon du joueur (comme les halls)
    const boxes = list.map(([cx, cz, hx, hz, a = 0]) => ({ cx, cz, hx, hz, c: Math.cos(a), s: Math.sin(a) }));

    // Repousse le point p hors de chaque boîte (cercle de rayon R contre rectangle orienté)
    function push(p) {
      for (let pass = 0; pass < 3; pass++)
        for (const b of boxes) {
          const dx = p.x - b.cx, dz = p.z - b.cz;
          const lx = dx * b.c + dz * b.s, lz = -dx * b.s + dz * b.c; // repère de la boîte
          const ex = lx - Math.max(-b.hx, Math.min(b.hx, lx)), ez = lz - Math.max(-b.hz, Math.min(b.hz, lz));
          const d = Math.hypot(ex, ez);
          if (d >= R) continue;
          let ox, oz; // déplacement dans le repère de la boîte
          if (d > 1e-6) { ox = (ex / d) * (R - d); oz = (ez / d) * (R - d); }
          else if (b.hx - Math.abs(lx) < b.hz - Math.abs(lz)) { ox = Math.sign(lx || 1) * (b.hx - Math.abs(lx) + R); oz = 0; } // centre dans la boîte
          else { ox = 0; oz = Math.sign(lz || 1) * (b.hz - Math.abs(lz) + R); }
          p.x += ox * b.c - oz * b.s; p.z += ox * b.s + oz * b.c;
        }
    }
    // Déplacement de « from » vers « to » en glissant le long des obstacles (par petits pas)
    function collide(from, to) {
      const dx = to.x - from.x, dz = to.z - from.z;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
      const p = { x: from.x, z: from.z, y: 0 };
      for (let i = 0; i < n; i++) { p.x += dx / n; p.z += dz / n; push(p); }
      return p;
    }
    return { collide, boxes };
  };
  const SalleInfo = makeCollider(SALLE_INFO_BOXES);
  window.SalleInfo = SalleInfo;

  // ---- Secrétariat pédagogique : collisions relevées sur salle-secretariat.glb (7 m × 12 m, centré sur l'origine) ----
  // Entrée vitrée au sud (x 1,3 à 2,3) : c'est le portail vers le hall B (on sort par le clic sur la porte). Les deux portes latérales du nord sont décoratives.
  window.Secretariat = makeCollider([
    [-3.45, 0, 0.05, 6], [3.45, 0, 0.05, 6], [0, -5.95, 3.5, 0.05], [-1.1, 5.95, 2.4, 0.05], [2.9, 5.95, 0.6, 0.05], [1.8, 5.95, 0.5, 0.05], // murs + remplissage de la porte d'entrée
    [1.65, 2.8, 0.4, 1.2], [1.65, 4, 0.4, 0.4], [2.45, 4, 0.8, 0.4],         // bureau 1 (plateau, arrondi, retour)
    [-1.65, 0.5, 0.4, 1.2], [-1.65, 1.7, 0.4, 0.4], [-2.45, 1.7, 0.8, 0.4],   // bureau 2
    [1.65, -2.4, 0.4, 1.2], [1.65, -1.2, 0.4, 0.4], [2.45, -1.2, 0.8, 0.4],   // bureau 3
    [0, -5.6, 0.55, 0.3], [-3.1, -3.5, 0.3, 0.55], [3.1, 0.4, 0.3, 0.55], [-3.1, 3.1, 0.3, 0.55], // armoires 1 à 4
    [-3.05, -1.9, 0.35, 0.7], [-2.55, -5.6, 0.45, 0.3], [-3.1, 4.65, 0.3, 0.45], [-1.6, -5.5, 0.35, 0.325], // table, meubles bas 1-2, photocopieur
    [2.5, 2.6, 0.3, 0.28], [-2.5, 0.3, 0.3, 0.28], [2.5, -2.6, 0.3, 0.28],   // fauteuils 1 à 3
  ]);

  // ---- Composants ----

  //Animation
  AFRAME.registerComponent("npc-animation", {
    schema: {
      clip: { default: "Idle" }
    },

    init() {
      this.el.addEventListener("model-loaded", () => {
        const model = this.el.getObject3D("mesh");
        if (!model) return;

        const clips = model.animations || [];
        console.log("Animations disponibles :", clips);

        const clip = clips.find(
          a => a.name.toLowerCase() ===
              this.data.clip.toLowerCase()
        );

        if (!clip) return;

        this.mixer = new THREE.AnimationMixer(model);
        this.mixer.clipAction(clip).play();
      });
    },

    tick(time, delta) {
      if (this.mixer) {
        this.mixer.update(delta / 1000);
      }
    }
  });


  // Texte dessiné sur un canvas : gère tous les caractères (accents, œ, «», …)
  const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
  AFRAME.registerComponent("utext", {
    schema: {
      value: { default: "" }, width: { default: 2 }, size: { default: 0.1 },
      color: { default: "#ffffff" }, align: { default: "center" },
      anchor: { default: "center" }, baseline: { default: "center" },
      weight: { default: "normal" }, order: { default: 0 },
    },
    init() {
      const t = this.el.dataset.text;
      this.text = t;
      if (t !== undefined) delete this.el.dataset.text;
      this.mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
      );
      this.mesh.raycast = () => {}; // le texte ne bloque jamais un clic
      this.el.setObject3D("mesh", this.mesh);
    },
    update() {
      const d = this.data;
      if (d.value !== "") this.text = d.value;
      if (this.text === undefined) this.text = "";
      const sig = JSON.stringify([this.text, d.width, d.size, d.color, d.align, d.anchor, d.baseline, d.weight, d.order]);
      if (sig === this.sig) return;
      this.sig = sig;
      this.draw();
    },
    draw() {
      const d = this.data, W = 1024;
      const ppu = W / d.width;
      const fpx = Math.max(12, Math.round(d.size * ppu));
      const lh = Math.round(fpx * 1.28), pad = Math.round(fpx * 0.3);
      const font = `${d.weight} ${fpx}px ${FONT}`;
      const c = document.createElement("canvas");
      c.width = W; c.height = 8;
      let ctx = c.getContext("2d");
      ctx.font = font;
      const maxW = W - 2 * pad;
      const lines = [];
      String(this.text).split("\n").forEach((para) => {
        if (para === "") { lines.push(""); return; }
        let cur = "";
        para.split(" ").forEach((w) => {
          const test = cur ? cur + " " + w : w;
          if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); cur = w; } else cur = test;
        });
        lines.push(cur);
      });
      const H = Math.min(4096, Math.max(lh, lines.length * lh + 2 * pad));
      c.height = H;
      ctx = c.getContext("2d");
      ctx.font = font;
      ctx.fillStyle = d.color;
      ctx.textBaseline = "middle";
      ctx.textAlign = d.align === "left" ? "left" : "center";
      const x = d.align === "left" ? pad : W / 2;
      lines.forEach((l, i) => ctx.fillText(l, x, pad + lh * (i + 0.5)));
      if (this.tex) this.tex.dispose();
      this.tex = new THREE.CanvasTexture(c);
      if (THREE.SRGBColorSpace) this.tex.colorSpace = THREE.SRGBColorSpace;
      const m = this.mesh.material;
      m.map = this.tex;
      m.depthTest = !(d.order > 0);
      m.needsUpdate = true;
      this.mesh.renderOrder = d.order;
      const w = d.width, h = H / ppu;
      this.mesh.scale.set(w, h, 1);
      this.mesh.position.set(d.anchor === "left" ? w / 2 : 0, d.baseline === "top" ? -h / 2 : 0, 0);
    },
    remove() {
      this.el.removeObject3D("mesh");
      if (this.tex) this.tex.dispose();
    },
  });

  // Ordre de rendu des panneaux (ils restent visibles même près d'un mur)
  AFRAME.registerComponent("hud-order", {
    schema: { type: "int", default: 100 },
    init() {
      this.set = () => { const m = this.el.getObject3D("mesh"); if (m) m.renderOrder = this.data; };
      this.el.addEventListener("object3dset", this.set);
      this.set();
    },
    update() { this.set(); },
  });

  AFRAME.registerComponent("player-info", {
    schema: { name: { default: "Invité" }, color: { default: "#5985ff" } },
    init() { this.apply = this.apply.bind(this); this.el.addEventListener("loaded", this.apply); },
    update() { this.apply(); requestAnimationFrame(this.apply); },
    apply() {
      const head = this.el.querySelector(".head");
      const tag = this.el.querySelector(".nametag");
      if (head) head.setAttribute("material", "color", this.data.color);
      if (tag) tag.setAttribute("utext", "value", this.data.name);
    },
  });

  // L'étiquette de pseudo regarde toujours le spectateur
  AFRAME.registerComponent("billboard", {
    tick() {
      const cam = this.el.sceneEl.camera;
      if (!cam) return;
      const p = new THREE.Vector3();
      cam.getWorldPosition(p);
      this.el.object3D.lookAt(p);
    },
  });

  // Le PNJ se tourne vers le joueur (rotation verticale uniquement)
  AFRAME.registerComponent("face-player", {
    init() { this.p = new THREE.Vector3(); this.m = new THREE.Vector3(); },
    tick() {
      const cam = this.el.sceneEl.camera;
      if (!cam) return;
      cam.getWorldPosition(this.p);
      this.el.object3D.getWorldPosition(this.m);
      this.el.object3D.rotation.y = Math.atan2(this.p.x - this.m.x, this.p.z - this.m.z);
    },
  });

  // Copie la pose monde de la caméra sur l'entité réseau (valable aussi en VR avec rig)
  AFRAME.registerComponent("follow-camera", {
    schema: { bounds: { type: "vec2", default: { x: 12, y: 12 } } },
    init() {
      this.p = new THREE.Vector3();
      this.q = new THREE.Quaternion();
      this.e = new THREE.Euler(0, 0, 0, "YXZ");
      this.last = null; // dernière position valide (collisions)
    },
    tick() {
      const camEl = document.getElementById("player");
      const rig = document.getElementById("rig");
      camEl.object3D.getWorldPosition(this.p);
      const bx = this.data.bounds.x - 0.6, bz = this.data.bounds.y - 0.6;
      let cx = Math.max(-bx, Math.min(bx, this.p.x));
      let cz = Math.max(-bz, Math.min(bz, this.p.z));
      const RW = { "hall-a": window.HallA, "hall-b": window.HallB, "salle-info": window.SalleInfo, secretariat: window.Secretariat }[this.el.sceneEl.dataset.room];
      if (RW) { // murs, arbres, escaliers
        const next = this.last ? RW.collide(this.last, { x: cx, z: cz }) : { x: cx, z: cz, y: 0 };
        ({ x: cx, z: cz } = next);
        this.last = next;
        // le joueur monte et descend avec le sol (escaliers, étage)
        this.p.y += next.y - rig.object3D.position.y;
        rig.object3D.position.y = next.y;
      }
      if (cx !== this.p.x || cz !== this.p.z) {
        rig.object3D.position.x += cx - this.p.x;
        rig.object3D.position.z += cz - this.p.z;
        this.p.x = cx; this.p.z = cz;
      }
      camEl.object3D.getWorldQuaternion(this.q);
      this.e.setFromQuaternion(this.q);
      const d = THREE.MathUtils.radToDeg;
      this.el.setAttribute("position", { x: this.p.x, y: this.p.y, z: this.p.z });
      this.el.setAttribute("rotation", { x: d(this.e.x), y: d(this.e.y), z: d(this.e.z) });
    },
  });

  // Déplacement au stick gauche en VR
  AFRAME.registerComponent("thumbstick-move", {
    schema: { speed: { default: 2.2 } },
    init() {
      this.axis = [0, 0];
      this.q = new THREE.Quaternion();
      this.e = new THREE.Euler(0, 0, 0, "YXZ");
      this.el.addEventListener("thumbstickmoved", (ev) => { this.axis = [ev.detail.x, ev.detail.y]; });
    },
    tick(t, dt) {
      const [x, y] = this.axis;
      if (Math.abs(x) < 0.12 && Math.abs(y) < 0.12) return;
      const camEl = document.getElementById("player");
      const rig = document.getElementById("rig");
      camEl.object3D.getWorldQuaternion(this.q);
      const yaw = this.e.setFromQuaternion(this.q).y;
      const s = (this.data.speed * dt) / 1000;
      rig.object3D.position.x += (x * Math.cos(yaw) + y * Math.sin(yaw)) * s;
      rig.object3D.position.z += (-x * Math.sin(yaw) + y * Math.cos(yaw)) * s;
    },
  });

  // Test du micro : si indisponible ou refusé, on se connecte sans audio (inutile dans le tutoriel individuel)
  const noAudio = params.get("audio") === "0" || solo;
  let hasMic = false;
  if (!noAudio) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      hasMic = true;
    } catch (e) {
      console.warn("Micro indisponible, connexion sans audio :", e);
    }
  }

  // =====================================================================
  //  Décor : petites fonctions qui renvoient du HTML A-Frame (meubles rigides en boîtes)
  // =====================================================================
  const [W, D] = room.size;
  const hw = W / 2, hd = D / 2, H = room.height || 4;
  const wallColor = room.wall || "#eef1f5";

  const B = (x, y, z, w, h, d, c) =>
    `<a-box position="${x} ${y} ${z}" width="${w}" height="${h}" depth="${d}" color="${c}"></a-box>`;
  const BM = (x, y, z, w, h, d, mat) =>
    `<a-box position="${x} ${y} ${z}" width="${w}" height="${h}" depth="${d}" material="${mat}"></a-box>`;
  const F = (x, y, z, w, h, d, c) => BM(x, y, z, w, h, d, `color: ${c}; shader: flat`);
  const PL = (x, y, z, w, h, c, extra = "") =>
    `<a-plane position="${x} ${y} ${z}" width="${w}" height="${h}" material="color: ${c}; shader: flat" ${extra}></a-plane>`;
  const G = (x, y, z, rot, inner) => `<a-entity position="${x} ${y} ${z}" rotation="0 ${rot} 0">${inner}</a-entity>`;
  const T = (text, o, x, y, z, rot = 0) =>
    `<a-entity position="${x} ${y} ${z}" rotation="0 ${rot} 0" ${ut(text, o)}></a-entity>`;

  // Table d'étudiant rigide : plateau + 2 flancs + panneau de façade
  const desk = (x, z, w = 1.8, d = 0.6, top = "#c19a6b", leg = "#6e6e76") =>
    B(x, 0.74, z, w, 0.04, d, top) +
    B(x - w / 2 + 0.03, 0.36, z, 0.04, 0.72, d - 0.05, leg) +
    B(x + w / 2 - 0.03, 0.36, z, 0.04, 0.72, d - 0.05, leg) +
    B(x, 0.5, z - d / 2 + 0.03, w - 0.1, 0.35, 0.025, leg);
  // Chaise rigide (dossier du côté +z si face = 1)
  const chair = (x, z, c = "#2f5d8a", face = 1) =>
    B(x, 0.45, z, 0.42, 0.05, 0.42, c) +
    B(x, 0.74, z + 0.2 * face, 0.42, 0.42, 0.05, c) +
    B(x, 0.22, z, 0.07, 0.43, 0.07, "#555");
  const bench = (x, z) =>
    B(x, 0.45, z, 1.8, 0.07, 0.5, "#8a6b4a") + B(x - 0.8, 0.22, z, 0.07, 0.44, 0.45, "#444") + B(x + 0.8, 0.22, z, 0.07, 0.44, 0.45, "#444");
  const column = (x, z) =>
    B(x, H / 2, z, 0.55, H, 0.55, "#e5e2da") + B(x, 0.15, z, 0.66, 0.3, 0.66, "#bfbab0");
  const plant = (x, z) =>
    B(x, 0.22, z, 0.4, 0.44, 0.4, "#8b5e3c") +
    `<a-sphere position="${x} 0.8 ${z}" radius="0.32" material="color: #2e7d4f; shader: flat"></a-sphere>` +
    `<a-sphere position="${x + 0.1} 1.12 ${z}" radius="0.22" material="color: #3a9a5e; shader: flat"></a-sphere>`;
  const extinguisher = (x, z) =>
    `<a-cylinder position="${x} 0.5 ${z}" radius="0.08" height="0.5" color="#d62828"></a-cylinder>` + B(x, 0.8, z, 0.06, 0.08, 0.06, "#222");

  const POSTER = ["#e76f51", "#2a9d8f", "#e9c46a", "#4a6fa5", "#f4a261", "#8ab17d"];
  const board = (x, y, z, rot, w, h) => {
    let s = B(0, 0, 0, w, h, 0.03, "#b08968");
    const cols = Math.max(2, Math.round(w / 0.7)), rows = h > 1.1 ? 2 : 1;
    const cw = (w - 0.2) / cols, ch = (h - 0.2) / rows;
    let k = 0;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        s += PL(-w / 2 + 0.1 + (c + 0.5) * cw, h / 2 - 0.1 - (r + 0.5) * ch, 0.02, cw - 0.1, ch - 0.1, POSTER[k++ % POSTER.length]);
    return G(x, y, z, rot, s);
  };
  const whiteboard = (x, y, z, rot, w, h) =>
    G(x, y, z, rot,
      B(0, 0, 0, w + 0.1, h + 0.1, 0.04, "#c9ced6") + PL(0, 0, 0.025, w, h, "#fafafa") + B(0, -h / 2 - 0.05, 0.06, w * 0.6, 0.03, 0.08, "#9a9a9a"));
  const clock = (x, y, z, rot) =>
    G(x, y, z, rot,
      `<a-circle radius="0.26" position="0 0 0.02" material="color: #fff; shader: flat"></a-circle>` +
      `<a-ring radius-inner="0.26" radius-outer="0.3" position="0 0 0.021" material="color: #222; shader: flat"></a-ring>` +
      B(0, 0.07, 0.03, 0.015, 0.16, 0.004, "#111") + B(0.06, 0, 0.03, 0.13, 0.015, 0.004, "#111"));
  const vending = (x, z, rot) =>
    G(x, 0, z, rot,
      B(0, 0.95, 0, 0.95, 1.9, 0.8, "#b8332b") + PL(0, 1.15, 0.41, 0.7, 1.0, "#f4d9a0") + B(0, 0.4, 0.41, 0.5, 0.14, 0.02, "#222") +
      T("BOISSONS", { width: 0.8, size: 0.1, color: "#fff" }, 0, 1.78, 0.41));
  const locker = (x, z, rot, c) =>
    G(x, 0, z, rot, B(0, 1.0, 0, 0.48, 2.0, 0.5, c) + F(0, 1.0, 0.26, 0.04, 0.3, 0.02, "#222") + F(0, 1.75, 0.26, 0.3, 0.02, 0.02, "#222"));
  const cabinet = (x, z, rot, w) => {
    let s = B(0, 0.9, 0, w, 1.8, 0.5, "#8d99a6");
    for (let i = 1; i < Math.round(w / 0.6); i++) s += F(-w / 2 + i * 0.6, 0.9, 0.26, 0.02, 1.7, 0.02, "#3b4651");
    return G(x, 0, z, rot, s);
  };
  const monitor = (x, y, z, w = 0.55, h = 0.32) =>
    BM(x, y, z, w, h, 0.03, "color: #0b1d33; emissive: #3a7bd5; emissiveIntensity: 0.8") + B(x, y - h / 2 - 0.05, z, 0.08, 0.1, 0.06, "#222");
  // Poste informatique : bureau + écran + clavier + chaise (face à -z)
  const station = (x, z, rot) =>
    G(x, 0, z, rot,
      desk(0, 0, 1.4, 0.7, "#e8e8e8", "#7a8696") + monitor(0, 1.02, -0.1) + B(0, 0.775, 0.12, 0.42, 0.02, 0.15, "#2a2a2a") + chair(0, 0.78, "#3d4b5c"));

  // ---- Structure : sol, plafond, murs, plinthes, fenêtres, plafonniers ----
  function structureHTML() {
    if (room.id === "hall-a") return hallAStructureHTML();
    if (room.id === "hall-b") return hallBStructureHTML();
    if (room.id === "ax12") return ax12StructureHTML();
    if (room.id === "bx30") return bx30StructureHTML();
    if (room.id === "salle-info") return infoStructureHTML();
    if (room.id === "secretariat") return secretariatStructureHTML();
    let s = "";
    s += `<a-plane id="floor" rotation="-90 0 0" width="${W}" height="${D}" color="${room.floor}"></a-plane>`;
    s += `<a-plane rotation="90 0 0" position="0 ${H} 0" width="${W}" height="${D}" color="#f7f7f5"></a-plane>`;
    s += B(0, H / 2, -hd, W, H, 0.2, wallColor) + B(0, H / 2, hd, W, H, 0.2, wallColor);
    s += B(-hw, H / 2, 0, 0.2, H, D, wallColor) + B(hw, H / 2, 0, 0.2, H, D, wallColor);
    // plinthes
    s += B(0, 0.06, -hd + 0.12, W - 0.2, 0.12, 0.04, "#6b6b6b") + B(0, 0.06, hd - 0.12, W - 0.2, 0.12, 0.04, "#6b6b6b");
    s += B(-hw + 0.12, 0.06, 0, 0.04, 0.12, D - 0.2, "#6b6b6b") + B(hw - 0.12, 0.06, 0, 0.04, 0.12, D - 0.2, "#6b6b6b");
    // fenêtres (murs est et ouest), évitées près des portes
    const n = Math.floor((D - 2) / 3.4) + 1;
    for (const sign of [-1, 1]) {
      const wallDoors = room.doors.filter((d) => Math.abs(d.position[0]) > hw - 1 && Math.sign(d.position[0]) === sign);
      for (let i = 0; i < n; i++) {
        const z = (i - (n - 1) / 2) * 3.4;
        if (wallDoors.some((d) => Math.abs(z - d.position[2]) < 2.6)) continue;
        s += G(sign * (hw - 0.1), 1.95, z, sign < 0 ? 90 : -90,
          B(0, 0, 0.02, 1.8, 1.5, 0.06, "#e9e9e9") + PL(0, 0, 0.06, 1.64, 1.34, "#cfe8ff") +
          B(0, 0, 0.07, 0.05, 1.34, 0.02, "#e9e9e9") + B(0, 0, 0.07, 1.64, 0.05, 0.02, "#e9e9e9") +
          B(0, -0.82, 0.1, 1.95, 0.06, 0.2, "#dcdcdc") + B(0, -1.45, 0.05, 1.2, 0.5, 0.1, "#f0f0f0"));
      }
    }
    // plafonniers
    const nx = Math.max(2, Math.floor(W / 5)), nz = Math.max(2, Math.floor(D / 4));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        s += F((i - (nx - 1) / 2) * (W / nx), H - 0.03, (j - (nz - 1) / 2) * (D / nz), 1.4, 0.05, 0.45, "#ffffff");
    // nom de la salle (mur sud)
    s += T(room.name, { width: 7, size: 0.32, color: "#223" }, 0, H - 0.6, hd - 0.12, 180);
    return s;
  }

  const REAL = ["hall-a", "hall-b", "ax12", "bx30"]; // salles dont les portes suivent le plan (ouvertures larges)
  const GLB_ROOMS = ["salle-info", "secretariat"]; // salles modélisées en GLB (porte = zone cliquable invisible + plaque)
  function doorsHTML() {
    if (GLB_ROOMS.includes(room.id)) return room.doors.map(infoDoorHTML).join("");
    if (REAL.includes(room.id)) return room.doors.map(hallADoorHTML).join("");
    return room.doors
      .map((d) => {
        const target = byId()[d.to];
        return `
      <a-entity class="door" data-to="${d.to}" position="${d.position.join(" ")}" rotation="0 ${d.rotation} 0">
        ${B(-1.32, 0.05, 0, 0.14, 2.95, 0.32, "#d6d6d6")}${B(1.32, 0.05, 0, 0.14, 2.95, 0.32, "#d6d6d6")}${B(0, 1.45, 0, 2.78, 0.14, 0.32, "#d6d6d6")}
        <a-box class="clickable slab" width="2.4" height="2.8" depth="0.25" color="#2d3a4a"></a-box>
        ${PL(0, 0.5, 0.13, 0.55, 0.8, "#9fc3df", 'opacity="0.55"')}
        ${B(0.95, -0.1, 0.2, 0.05, 0.3, 0.05, "#cfcfcf")}
        ${B(0, 2.05, 0.03, 2.7, 0.85, 0.04, "#1d3b63")}
        <a-entity class="door-label" position="0 2.05 0.06" ${ut(doorLabel(target), { width: 2.55, size: 0.17, color: "#ffffff" })}></a-entity>
      </a-entity>`;
      })
      .join("");
  }
  const lockedTo = (id) => !isUnlocked(id);
  function doorLabel(r) { return `→ ${r.name}\n${lockedTo(r.id) ? "VERROUILLÉE" : `${r.count}/${r.capacity}`}`; }

  // ---- AX12 : amphi 15 m × 15 m (mobilier dans hall-a.js) ----
  function ax12HTML() {
    let s = `<a-entity halla-geo="amphi"></a-entity>`;
    // vidéo du cours projetée sur le tableau
    s += PL(-0.9, 2.85, -7.33, 5.15, 2.96, "#161616");
    s += `<a-video id="board" class="clickable" src="#cours" width="5" height="2.81" position="-0.9 2.85 -7.31"></a-video>`;
    // état de la vidéo et bouton 360, sur la face de l'estrade
    s += `<a-entity id="board-status" position="-1.9 0.32 -5.18" ${ut("", { width: 3.6, size: 0.11, color: "#111" })}></a-entity>`;
    s += `<a-plane id="btn360" class="clickable" width="1.5" height="0.4" material="color: #3b7dd8; shader: flat" position="1.5 0.3 -5.18">
            <a-entity position="0 0 0.01" ${ut("Vue 360°", { width: 1.4, size: 0.17, color: "#ffffff" })}></a-entity></a-plane>`;
    return s;
  }

  // ---- Structure d'AX12 : sol vert, murs blancs, dalles lumineuses ----
  function ax12StructureHTML() {
    let s = `<a-plane id="floor" rotation="-90 0 0" width="${W}" height="${D}" color="${room.floor}"></a-plane>`;
    s += `<a-plane rotation="90 0 0" position="0 ${H} 0" width="${W}" height="${D}" color="#e9e9e5"></a-plane>`;
    s += B(0, H / 2, -hd, W, H, 0.2, wallColor) + B(0, H / 2, hd, W, H, 0.2, wallColor);
    s += B(-hw, H / 2, 0, 0.2, H, D, wallColor) + B(hw, H / 2, 0, 0.2, H, D, wallColor);
    for (const x of [-4.5, 0, 4.5]) for (const z of [-4.5, -1.5, 1.5, 4.5]) s += F(x, H - 0.03, z, 0.9, 0.04, 0.9, "#ffffff");
    return s;
  }

  // ---- Salle informatique : modèle 3D (assets/salle-info.glb : sol, murs, plafond, fenêtres, tables, chaises, ordinateurs, tableau, portes) ----
  // Le modèle fait 7 m × 10 m, centré sur l'origine, sol à y = 0 : aucun recalage nécessaire.
  function infoStructureHTML() {
    return `<a-entity gltf-model="/assets/salle-info.glb"></a-entity>`;
  }
  // Porte vers le hall B : le vantail est dans le modèle 3D (porte double du mur sud), on ajoute seulement
  // une zone cliquable invisible par-dessus et la plaque de nom au-dessus du cadre.
  function secretariatStructureHTML() {
    return `<a-entity gltf-model="/assets/salle-secretariat.glb"></a-entity>`;
  }
  function infoDoorHTML(d) {
    const target = byId()[d.to], w = d.width || 1.8, [px, py, pw, ph] = d.plate || [0, 1.35, 1.7, 0.54]; // plaque : [x local, y, largeur, hauteur]
    return `
      <a-entity class="door" data-to="${d.to}" position="${d.position.join(" ")}" rotation="0 ${d.rotation} 0">
        <a-box class="clickable slab" position="0 -0.25 0.05" width="${w}" height="2.3" depth="0.2" material="opacity: 0; transparent: true; depthWrite: false"></a-box>
        ${B(px, py, 0, pw, ph, 0.04, "#1d3b63")}
        <a-entity class="door-label" position="${px} ${py} 0.03" ${ut(doorLabel(target), { width: pw - 0.08, size: Math.min(0.095, ph * 0.2), color: "#ffffff" })}></a-entity>
      </a-entity>`;
  }

  // ---- BX30 : modèle 3D de l'amphi (salle-bx30.glb), recentré sur la salle de 12 m × 11 m ----
  function bx30StructureHTML() {
    let s = `<a-plane id="floor" rotation="-90 0 0" position="0 -0.02 0" width="${W}" height="${D}" color="${room.floor}"></a-plane>`;
    s += `<a-plane rotation="90 0 0" position="0 ${H} 0" width="${W}" height="${D}" color="#f2f2ee"></a-plane>`;
    s += `<a-entity gltf-model="/assets/salle-bx30.glb" position="0 0 -0.5"></a-entity>`;
    for (const x of [-3, 3]) for (const z of [-3.5, 0, 3.5]) s += F(x, H - 0.03, z, 1.4, 0.05, 0.45, "#ffffff");
    return s;
  }
  // Écran de projection de BX30 : accès au module Genially
  function bx30HTML() {
    const g = sc.genially;
    if (!g) return "";
    return `<a-entity position="3 2.3 -5.34">
      <a-plane id="gen-screen" class="clickable" width="2.4" height="1.6" material="color: #15346b; shader: flat"></a-plane>
      ${T(g.screenTitle || "COURS 0", { width: 2.2, size: 0.26, color: "#ffd54a", weight: "bold" }, 0, 0.45, 0.02)}
      ${T(g.screenSub || "", { width: 2.2, size: 0.15, color: "#ffffff" }, 0, 0.1, 0.02)}
      ${T("▶ " + (g.screenCta || "Cliquez pour commencer"), { width: 2.2, size: 0.13, color: "#9fd0ff" }, 0, -0.4, 0.02)}
    </a-entity>`;
  }

  // ---- Hall A : rez-de-chaussée complet d'après la carte (géométrie dans hall-a.js) ----
  const HA = window.HallA;
  function hallAStructureHTML() {
    // le sol reçoit sa texture (pavés) après la création de la scène
    let s = `<a-plane id="floor" rotation="-90 0 0" width="${W}" height="${D}" color="#cbc3b9"></a-plane>`;
    s += `<a-plane rotation="90 0 0" position="0 ${H} 0" width="${W}" height="${D}" color="#f7f7f5"></a-plane>`;
    // verrière au-dessus de l'atrium
    for (const px of [245, 290, 335]) for (let py = 210; py <= 510; py += 60) s += F(HA.X(px), H - 0.03, HA.Z(py), 2.6, 0.05, 3.2, "#ffffff");
    // éclairages des salles et couloirs
    for (const [px, py] of [[326, 70], [326, 150], [95, 130], [125, 450], [125, 560], [180, 624], [260, 624], [322, 575], [322, 660], [398, 624], [420, 340], [500, 340]])
      s += F(HA.X(px), 3.57, HA.Z(py), 0.9, 0.03, 0.9, "#ffffff");
    s += `<a-entity halla-geo="hall"></a-entity><a-entity halla-doors></a-entity>`;
    // plaques des salles, au-dessus des portes
    HA.LABELS.forEach(([name, px, py, nx, ny]) => {
      if (name === "Profs" && room.doors.some((d) => d.to === "bureau-profs")) return; // la porte a son propre panneau
      const x = HA.X(px) + nx * 0.14, z = HA.Z(py) + ny * 0.14, rot = (Math.atan2(nx, ny) * 180) / Math.PI;
      s += G(x, 2.74, z, rot, B(0, 0, 0, 0.9, 0.32, 0.03, "#1d3b63") + T(name, { width: 0.86, size: 0.17, color: "#fff" }, 0, 0, 0.025));
    });
    // étage 1 : plaques des bureaux et panneaux indicateurs
    HA.upper.plates.forEach(({ label, p: [x, y, z], rot }) => {
      s += G(x, y, z, rot, B(0, 0, 0, 0.6, 0.2, 0.02, "#1d3b63") + T(label, { width: 0.58, size: 0.09, color: "#fff" }, 0, 0, 0.016));
    });
    HA.upper.boards.forEach((bd) => {
      const [x, y, z] = bd.p;
      if (bd.kind === "window") {
        // fenêtre à cadre bois, vitre dépolie, plan d'évacuation + panneau orange du 1er étage
        const fw = 1.3, fh = 1.3, wd = "#8a5424";
        let g = B(0, fh / 2 - 0.04, 0, fw, 0.08, 0.1, wd) + B(0, -fh / 2 + 0.04, 0, fw, 0.08, 0.1, wd) +
          B(-fw / 2 + 0.04, 0, 0, 0.08, fh, 0.1, wd) + B(fw / 2 - 0.04, 0, 0, 0.08, fh, 0.1, wd) +
          PL(0, 0, 0.02, fw - 0.1, fh - 0.1, "#cfd6d8", 'opacity="0.55" transparent="true"');
        // plan d'évacuation (à gauche pour qui regarde)
        g += B(0.33, 0.05, 0.035, 0.36, 0.26, 0.012, "#f4f4f2") + PL(0.33, 0.14, 0.043, 0.34, 0.03, "#2f6b3a") +
          T("PLAN D'ÉVACUATION", { width: 0.32, size: 0.02, color: "#fff", weight: "bold" }, 0.33, 0.14, 0.046) +
          PL(0.33, 0.02, 0.043, 0.12, 0.13, "#9fb8a3");
        // panneau orange
        const lines = ["←  Bureaux AX124 à AX130", "←  Bureaux AX155 à AX160 bis", "←  Toilettes", "Bureaux AX131 à AX14x  →", "Bureaux AX101 à AX108  →"];
        g += B(-0.2, 0.0, 0.035, 0.27, 0.37, 0.012, "#f4f4f2") + PL(-0.2, 0.135, 0.043, 0.27, 0.035, "#e8822c") +
          T("Bâtiment PELVOUX", { width: 0.25, size: 0.017, color: "#16213a" }, -0.2, 0.19, 0.045) +
          T("1er étage", { width: 0.25, size: 0.019, color: "#fff", weight: "bold" }, -0.2, 0.135, 0.046) +
          T(lines.join("\n"), { width: 0.25, size: 0.0155, color: "#16213a" }, -0.2, -0.03, 0.046);
        s += G(x, y, z, bd.rot, g);
        return;
      }
      const w = bd.land ? 0.36 : 0.24, rowsN = bd.rows.reduce((n, r) => n + r.length - 1, 0);
      const h = bd.land ? 0.25 : Math.max(0.2, 0.1 + rowsN * 0.03 + 0.03);
      const body = bd.rows.map((r) => r[0] + "  " + r.slice(1).join(", "));
      const half = bd.land ? Math.ceil(body.length / 2) : body.length;
      let g = B(0, 0, 0, w, h, 0.012, "#f4f4f2") + PL(0, h / 2 - 0.022, 0.008, w - 0.02, 0.032, "#1b2b46") +
        T("HALL A", { width: 0.1, size: 0.016, color: "#fff", weight: "bold" }, w / 2 - 0.07, h / 2 - 0.022, 0.011) +
        T("Bâtiment PELVOUX", { width: w - 0.04, size: 0.014, color: "#1b2b46" }, 0, h / 2 - 0.058, 0.011);
      if (bd.land) {
        g += T(body.slice(0, half).join("\n"), { width: w / 2 - 0.02, size: 0.0105, color: "#16213a" }, -w / 4, h / 2 - 0.095 - half * 0.0075, 0.011) +
          T(body.slice(half).join("\n"), { width: w / 2 - 0.02, size: 0.0105, color: "#16213a" }, w / 4, h / 2 - 0.095 - (body.length - half) * 0.0075, 0.011);
      } else {
        g += T(body.join("\n"), { width: w - 0.03, size: 0.0115, color: "#16213a" }, 0, h / 2 - 0.085 - rowsN * 0.0135, 0.011);
      }
      let top = h / 2;
      if (bd.plate) {
        const ph = 0.05 + bd.plate.length * 0.02;
        g += B(0, top + ph / 2, 0, w * 0.55, ph, 0.014, "#1d3b63") + T(bd.plate.join("\n"), { width: w * 0.5, size: 0.016, color: "#eadfc4" }, 0, top + ph / 2, 0.009);
      }
      if (bd.note) g += B(0, -h / 2 - 0.1, 0, 0.19, 0.15, 0.006, "#fbfbfb") + T(bd.note, { width: 0.17, size: 0.0125, color: "#c43c3c" }, 0, -h / 2 - 0.1, 0.005);
      s += `<a-entity class="hboard" data-cx="${bd.door[0]}" data-cz="${bd.door[1]}"></a-entity>`.replace("></a-entity>", ">" + G(x, y, z, bd.rot, g) + "</a-entity>");
    });
    // panneaux verticaux « AMPHI »
    HA.SIGNS.forEach(([px, py, nx, ny]) => {
      const rot = (Math.atan2(nx, ny) * 180) / Math.PI;
      s += G(HA.X(px) + nx * 0.15, 1.35, HA.Z(py) + ny * 0.15, rot,
        B(0, 0, 0, 0.46, 2.1, 0.04, "#6b7076") + PL(0, -0.1, 0.025, 0.38, 1.8, "#e9eaea") +
        T("A\nM\nP\nH\nI", { width: 0.4, size: 0.22, color: "#111", weight: "bold" }, 0, -0.1, 0.035));
    });
    return s;
  }

  function hallAHTML() {
    const { X, Z } = HA;
    let s = clock(X(255), 3.35, Z(179.5) + 0.13, 0) + extinguisher(X(205), Z(190));
    // enseigne suspendue entre les deux arbres et le sud de l'atrium
    s += G(X(287), 0, Z(420), 0,
      B(0, 3.3, 0, 4.2, 0.6, 0.06, "#1d3b63") + B(-1.8, 5.5, 0, 0.03, 4.2, 0.03, "#888") + B(1.8, 5.5, 0, 0.03, 4.2, 0.03, "#888") +
      T("Bâtiment Pelvoux · Hall A", { width: 4, size: 0.26, color: "#fff" }, 0, 3.3, 0.04) +
      T("Bâtiment Pelvoux · Hall A", { width: 4, size: 0.26, color: "#fff" }, 0, 3.3, -0.04, 180));
    return s;
  }

  const DOOR_COLOR = room.id === "ax12" || room.id === "bx30" ? "#2a9aa6" : "#8b9097"; // turquoise dans les amphis, grises dans les halls
  // Portes qui mènent à une autre scène (AX12, hall B, BX30) : à la taille du plan
  function hallADoorHTML(d) {
    const target = byId()[d.to], w = d.width, hw2 = w / 2, plate = Math.max(w, 1.7);
    return `
      <a-entity class="door" data-to="${d.to}" data-link="${d.link || ""}" position="${d.position.join(" ")}" rotation="0 ${d.rotation} 0">
        ${B(-hw2 - 0.05, 0.15, 0, 0.1, 3.1, 0.38, "#9a5a26")}${B(hw2 + 0.05, 0.15, 0, 0.1, 3.1, 0.38, "#9a5a26")}
        ${B(0, 1.03, 0, w + 0.2, 0.1, 0.38, "#9a5a26")}${B(0, 1.68, 0, w + 0.2, 0.1, 0.38, "#9a5a26")}
        <a-box class="clickable slab" position="0 -0.2 0" width="${w}" height="2.36" depth="0.34" color="${DOOR_COLOR}"></a-box>
        ${B(0.36, 0.2, 0.176, 0.34, 0.66, 0.01, "#9a5a26")}${PL(0.36, 0.2, 0.183, 0.26, 0.58, "#c4d6d4")}
        ${B(0.07, -0.35, 0.21, 0.2, 0.05, 0.05, "#222222")}${B(0, -0.2, 0.173, 0.03, 2.36, 0.005, "#55595e")}
        ${B(0, 1.355, 0.19, plate, 0.54, 0.04, "#1d3b63")}
        <a-entity class="door-label" position="0 1.355 0.22" ${ut(doorLabel(target), { width: plate - 0.08, size: 0.095, color: "#ffffff" })}></a-entity>
      </a-entity>`;
  }

  // ---- Hall B : rez-de-chaussée complet d'après la carte (géométrie dans hall-b.js) ----
  const HB = window.HallB;
  function hallBStructureHTML() {
    // le sol reçoit sa texture (carrelage rose) après la création de la scène
    let s = `<a-plane id="floor" rotation="-90 0 0" width="${W}" height="${D}" color="#b98f89"></a-plane>`;
    s += `<a-plane rotation="90 0 0" position="0 ${H} 0" width="${W}" height="${D}" color="#f7f7f5"></a-plane>`;
    s += `<a-entity hallb-geo="hall"></a-entity><a-entity hallb-doors></a-entity>`;
    // plaques des salles, au-dessus des portes
    HB.LABELS.forEach(([name, px, py, nx, ny]) => {
      const x = HB.X(px) + nx * 0.14, z = HB.Z(py) + ny * 0.14, rot = (Math.atan2(nx, ny) * 180) / Math.PI;
      s += G(x, 2.74, z, rot, B(0, 0, 0, 1.2, 0.32, 0.03, "#1d3b63") + T(name, { width: 1.14, size: 0.16, color: "#fff" }, 0, 0, 0.025));
    });
    // panneaux verticaux « AMPHI »
    HB.SIGNS.forEach(([px, py, nx, ny]) => {
      const rot = (Math.atan2(nx, ny) * 180) / Math.PI;
      s += G(HB.X(px) + nx * 0.15, 1.35, HB.Z(py) + ny * 0.15, rot,
        B(0, 0, 0, 0.46, 2.1, 0.04, "#6b7076") + PL(0, -0.1, 0.025, 0.38, 1.8, "#e9eaea") +
        T("A\nM\nP\nH\nI", { width: 0.4, size: 0.22, color: "#111", weight: "bold" }, 0, -0.1, 0.035));
    });
    return s;
  }

  // Décor du hall B (banc, tableaux, casiers, plantes, colonnes, horloge, secrétariat, lecteur de badge)
  function hallBHTML() {
    const { X, Z } = HB;
    let s = "";
    HB.COLUMNS.forEach(([px, py, h]) => { const hh = h || H; s += B(X(px), hh / 2, Z(py), 0.55, hh, 0.55, "#e5e2da") + B(X(px), 0.15, Z(py), 0.66, 0.3, 0.66, "#bfbab0"); });
    for (let i = 0; i < 10; i++) s += locker(X(366 + i * 6.4), Z(716) + 0.35, 0, i % 2 ? "#5e7aa3" : "#4a6a96");
    
    // enseigne suspendue au-dessus de l'arrivée
    s += G(X(320), 0, Z(432), 0,
      B(0, 3.3, 0, 4.2, 0.6, 0.06, "#1d3b63") + B(-1.8, 5.5, 0, 0.03, 4.2, 0.03, "#888") + B(1.8, 5.5, 0, 0.03, 4.2, 0.03, "#888") +
      T("Bâtiment Pelvoux · Hall B", { width: 4, size: 0.26, color: "#fff" }, 0, 3.3, 0.04) +
      T("Bâtiment Pelvoux · Hall B", { width: 4, size: 0.26, color: "#fff" }, 0, 3.3, -0.04, 180));
    // monte-charge (gros cube vert) : plaque « MC » sur la face sud
    s += G(X(287), 0, Z(630) + 0.1, 0, B(0, 2.75, 0, 1.6, 0.4, 0.04, "#1d3b63") + T("MC · Monte-charge", { width: 1.5, size: 0.17, color: "#fff" }, 0, 2.75, 0.03, 0));
    // le secrétariat pédagogique est désormais une salle à part (secretariat.glb), atteinte par la porte du mur nord
    // salle informatique : enseigne, ligne jaune, lecteur de badge du digicode
    s += G(X(190.5), 0, Z(716) - 0.3, 180, B(0, 3.2, 0, 3.6, 0.5, 0.04, "#1d3b63") + T("Salle informatique libre", { width: 3.4, size: 0.24, color: "#fff" }, 0, 3.2, 0.03));
    s += `<a-plane position="${X(190.5)} 0.012 ${Z(695)}" rotation="-90 0 0" width="0.2" height="3.2" material="color: #f2c14e; shader: flat"></a-plane>`;
    s += B(X(190.5) + 1.3, 1.2, Z(716) - 0.1, 0.16, 0.24, 0.08, "#222") +
      `<a-sphere position="${X(190.5) + 1.3} 1.3 ${Z(716) - 0.15}" radius="0.025" material="color: ${state.codeOk ? "#2ecc71" : "#e74c3c"}; shader: flat"></a-sphere>`;
    return s;
  }

  // ---- Salle informatique ----
  // Le mobilier (tables, chaises, ordinateurs, tableau, armoire) est dans salle-info.glb : il ne reste que l'indice,
  // posé dans l'allée centrale (zone libre entre les deux rangées de tables).
  function infoHTML() {
    let s = "";
    s += `<a-image id="photo" class="clickable" src="/assets/robot.svg" width="0.7" height="0.525" position="-1.3 0.03 -1" rotation="-90 0 25"></a-image>`;
    if (!state.photoFound)
      s += `<a-ring id="beacon" position="-1.3 0.02 -1" rotation="-90 0 0" radius-inner="0.45" radius-outer="0.5" material="color: #ffd54a; shader: flat"
          animation="property: scale; from: 1 1 1; to: 1.3 1.3 1.3; dir: alternate; loop: true; dur: 900"></a-ring>`;
    return s;
  }

  // ---- Bureaux des professeurs (semaine 2) : couloir de portes à nom, une seule est la bonne ----
  function profsHTML() {
    let s = "";
    const frame = "#c9c4b8";
    (sc.offices || []).forEach((o, i) => {
      s += G(o.x, 0, -hd + 0.16, 0,
        B(-0.56, 1.1, 0, 0.1, 2.2, 0.2, frame) + B(0.56, 1.1, 0, 0.1, 2.2, 0.2, frame) + B(0, 2.25, 0, 1.22, 0.1, 0.2, frame) +
        `<a-box class="clickable office" data-office="${i}" position="0 1.05 0.02" width="1" height="2.1" depth="0.14" color="#8a5a3c"></a-box>` +
        B(0.38, 1.0, 0.12, 0.05, 0.05, 0.08, "#d8d8d8") +
        B(1.2, 1.55, 0.02, 0.8, 0.3, 0.03, "#f4f1ea") + T(o.name, { width: 0.74, size: 0.1, color: "#223" }, 1.2, 1.55, 0.045));
    });
    s += B(0, 3.2, -hd + 0.12, 6.4, 0.6, 0.04, "#1d3b63") + T("Bureaux des enseignants", { width: 6.2, size: 0.3, color: "#fff" }, 0, 3.2, -hd + 0.15);
    s += bench(-5, hd - 1.2) + bench(5, hd - 1.2) + plant(-7.2, hd - 1) + plant(7.2, hd - 1);
    s += board(hw - 0.12, 1.9, 0, -90, 3, 1.3) + board(-hw + 0.12, 1.9, 0, 90, 3, 1.3);
    s += clock(-3, 3.0, hd - 0.12, 180) + extinguisher(3.5, hd - 0.25);
    return s;
  }

  // ---- Tutoriel : 6 ateliers dans une salle neutre ----
  function tutoHTML() {
    if (!tuto) return "";
    const L = tuto.labels || [];
    const lab = (i, x, y, z, rot = 0) => T(L[i] || "", { width: 2.6, size: 0.17, color: "#223", weight: "bold" }, x, y, z, rot);
    let s = "";
    // 1. cercle au sol
    s += `<a-ring id="t1-ring" position="-5 0.03 -3.5" rotation="-90 0 0" radius-inner="0.6" radius-outer="0.85" material="color: #9aa3ad; shader: flat"></a-ring>` + lab(0, -5, 1.2, -3.5);
    // 2. balise sur le mur est
    s += G(8.85, 1.9, -1.7, -90, `<a-box id="t2-box" width="0.9" height="0.9" depth="0.05" material="color: #9aa3ad; shader: flat"></a-box>` + T("!", { width: 0.8, size: 0.7, color: "#ffffff", weight: "bold" }, 0, 0, 0.04));
    s += lab(1, 8.8, 2.75, -1.7, -90);
    // 3. sphère sur un socle
    s += B(-1.5, 0.45, -4.5, 0.5, 0.9, 0.5, "#6b7280") +
      `<a-sphere id="t3-ball" class="clickable" position="-1.5 1.15 -4.5" radius="0.25" material="color: #9aa3ad; shader: flat"></a-sphere>` + lab(2, -1.5, 1.8, -4.5);
    // 4. panneau d'information sur le mur nord
    s += B(3.5, 1.7, -5.88, 2.4, 1.5, 0.06, "#b08968") +
      `<a-plane id="t4-board" class="clickable" position="3.5 1.7 -5.83" width="2.2" height="1.3" material="color: #c9ced6; shader: flat"></a-plane>` +
      T("Panneau d'information", { width: 2, size: 0.15, color: "#223" }, 3.5, 1.95, -5.8) + T("Cliquez ici", { width: 2, size: 0.13, color: "#4a5560" }, 3.5, 1.5, -5.8) + lab(3, 3.5, 2.7, -5.8);
    // 5. repère au-dessus du guide (le personnage est défini dans tutorial-s1.json)
    s += `<a-sphere id="t5-mark" position="6.5 2.3 -3.5" radius="0.12" material="color: #9aa3ad; shader: flat"></a-sphere>` + lab(4, 6.5, 2.65, -3.5);
    // 6. écran vidéo sur le mur sud
    s += B(-4, 1.9, 5.86, 3.2, 1.85, 0.05, "#15171b") + `<a-box id="t6-frame" position="-4 1.9 5.84" width="3.3" height="1.95" depth="0.02" material="color: #9aa3ad; shader: flat"></a-box>` +
      `<a-video id="t6-video" class="clickable" src="#tvid" width="3" height="1.6875" position="-4 1.9 5.8" rotation="0 180 0"></a-video>` +
      `<a-entity id="t6-status" position="-4 0.75 5.8" rotation="0 180 0" ${ut("", { width: 3.2, size: 0.11, color: "#223" })}></a-entity>` + lab(5, -4, 3.1, 5.8, 180);
    return s;
  }

  // ---- Écran institutionnel (lundi) : s'allume après quelques minutes de jeu ----
  function screenHTML() {
    const c = sc.screen, [x, y, z] = c.pos;
    return G(x, y, z, c.rot || 0,
      B(0, 0, 0, 1.9, 1.1, 0.08, "#15171b") +
      `<a-plane id="tv-screen" class="clickable" position="0 0 0.045" width="1.8" height="1.0" material="color: #101318; shader: flat"></a-plane>` +
      `<a-entity id="tv-text" position="0 0.08 0.06" ${ut("Écran d'information", { width: 1.7, size: 0.1, color: "#8aa0b8" })}></a-entity>` +
      `<a-entity id="tv-sub" position="0 -0.25 0.06" ${ut("UFR ST · Bâtiment Pelvoux", { width: 1.7, size: 0.07, color: "#8aa0b8" })}></a-entity>`);
  }

  // ---- Écran Hyperplanning (secrétariat, mardi) ----
  function hyperHTML() {
    const c = sc.hyper, [x, y, z] = c.pos;
    const Gk = (px, py, pz, rot, k, inner) => `<a-entity position="${px} ${py} ${pz}" rotation="0 ${rot} 0" scale="${k} ${k} ${k}">${inner}</a-entity>`;
    return Gk(x, y, z, c.rot || 0, c.scale || 1,
      B(0, 1.95, 0, 3.15, 1.82, 0.08, "#15171b") +
      `<a-video id="hyper-screen" class="clickable" src="#hyper" width="3" height="1.6875" position="0 1.95 0.05"></a-video>` +
      `<a-entity id="hyper-status" position="0 1.0 0.05" ${ut("", { width: 3.2, size: 0.1, color: "#223" })}></a-entity>` +
      `<a-plane id="hyper-btn" class="clickable" visible="false" width="2.2" height="0.3" material="color: #2a9d5c; shader: flat" position="0 0.7 0.05">
         <a-entity position="0 0 0.01" ${ut("Voir mon emploi du temps", { width: 2.1, size: 0.13, color: "#ffffff", weight: "bold" })}></a-entity></a-plane>`);
  }

  // ---- Affiche « Démonstration robotique – Annulée » sur les portes d'AX12 (mardi) ----
  function posterHTML() {
    const c = sc.poster;
    return room.doors.filter((d) => d.to === c.target).map((d) => {
      const r = (d.rotation * Math.PI) / 180, lx = -0.3, lz = 0.2;
      const x = d.position[0] + lx * Math.cos(r) + lz * Math.sin(r), z = d.position[2] - lx * Math.sin(r) + lz * Math.cos(r);
      return `<a-entity class="poster-g" data-px="${x}" data-pz="${z}" position="${x} 1.55 ${z}" rotation="0 ${d.rotation} 0"
          animation="property: scale; from: 1 1 1; to: 1.07 1.07 1.07; dir: alternate; loop: true; dur: 900">
        <a-box class="clickable poster" width="0.46" height="0.62" depth="0.012" color="#f6f3ea"></a-box>
        ${PL(0, 0.24, 0.008, 0.4, 0.1, "#1d3b63")}
        ${T("DÉMONSTRATION", { width: 0.38, size: 0.05, color: "#ffffff", weight: "bold" }, 0, 0.255, 0.012)}
        ${T("ROBOTIQUE", { width: 0.38, size: 0.05, color: "#ffffff", weight: "bold" }, 0, 0.215, 0.012)}
        ${PL(0, -0.02, 0.008, 0.4, 0.2, "#c43c3c")}
        ${T("ANNULÉE", { width: 0.38, size: 0.075, color: "#ffffff", weight: "bold" }, 0, -0.02, 0.012)}
      </a-entity>`;
    }).join("");
  }

  const extraHTML = () => {
    let s = "";
    if (sc.screen && room.id === sc.screen.room) s += screenHTML();
    if (sc.hyper && room.id === sc.hyper.room) s += hyperHTML();
    if (sc.poster && room.id === sc.poster.room) s += posterHTML();
    return s;
  };
  const propsHTML = () =>
    ({ ax12: ax12HTML, "hall-a": hallAHTML, "hall-b": hallBHTML, "salle-info": infoHTML, "bureau-profs": profsHTML, tutoriel: tutoHTML, bx30: bx30HTML }[room.id] || (() => ""))() + extraHTML();

  // ---- PNJ : modèle 3D (GLB) avec figurine de secours ----
  const npcCfg = sc.npc || null;
  const npcHTML = !npcCfg ? "" : `
    <a-entity id="npc" position="${(npcCfg.pos || [2.2, 0, 4.2]).join(" ")}" face-player>
      <a-entity id="npc-fallback">
        ${B(-0.1, 0.45, 0, 0.14, 0.9, 0.16, "#2b3a55")}${B(0.1, 0.45, 0, 0.14, 0.9, 0.16, "#2b3a55")}
        ${B(0, 1.2, 0, 0.42, 0.6, 0.22, "#2f6f4f")}${B(-0.28, 1.2, 0, 0.1, 0.55, 0.12, "#2f6f4f")}${B(0.28, 1.2, 0, 0.1, 0.55, 0.12, "#2f6f4f")}
        <a-sphere position="0 1.65 0" radius="0.13" material="color: #e0b48a; shader: flat"></a-sphere>
      </a-entity>
      ${npcCfg.model ? `<a-entity id="npc-model" rotation="0 ${npcCfg.rotationY || 0} 0"></a-entity>` : ""}
      <a-cylinder class="clickable npc-hit" position="0 0.95 0" radius="0.45" height="1.9" material="opacity: 0; transparent: true; depthWrite: false"></a-cylinder>
      <a-entity billboard position="0 2.1 0" ${ut(npcCfg.name, { width: 1.8, size: 0.14, color: "#223" })}></a-entity>
      <a-entity billboard position="0 2.45 0" ${ut("!", { width: 0.6, size: 0.4, color: "#d9a400", weight: "bold" })}
        animation="property: position; from: 0 2.4 0; to: 0 2.55 0; dir: alternate; loop: true; dur: 700"></a-entity>
    </a-entity>`;

  // ---- Chargement d'un GLB : mis à la bonne taille, pieds au sol ----
  // scale > 0 : échelle imposée (pour un GLB Mixamo dont la boîte englobante est trompeuse, ex. le secrétaire assis)
  function fitModel(modelEl, path, height, onFit, scale) {
    modelEl.addEventListener("model-loaded", () => {
      const obj = modelEl.getObject3D("mesh");
      if (!obj) return;
      if (scale > 0) { modelEl.object3D.scale.set(scale, scale, scale); if (onFit) onFit(); return; }
      obj.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(obj);
      const hgt = box.max.y - box.min.y;
      if (hgt > 0 && isFinite(hgt)) {
        const s = (height || 1.75) / hgt;
        modelEl.object3D.scale.set(s, s, s);
        modelEl.object3D.position.y = -box.min.y * s;
      }
      if (onFit) onFit();
    });
    modelEl.addEventListener("model-error", () =>
      console.warn(`[PNJ] modèle introuvable : ${path} (figurine de secours affichée)`));
    modelEl.setAttribute("npc-animation", {
      clip: "mixamo.com"
    });

    modelEl.setAttribute("gltf-model", path);

  }

  // ---- Zone de clic d'un PNJ : calée sur le personnage tel qu'il est réellement affiché ----
  // (on mesure les os du squelette : fiable même pour un GLB Mixamo dont la boîte englobante est fausse,
  //  ce qui oblige à mettre une "height" minuscule dans le scénario)
  function fitHit(entity, modelEl, hitEl, radius = 0.45) {
    const root = modelEl.getObject3D("mesh");
    if (!root || !hitEl) return;
    entity.object3D.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(entity.object3D.matrixWorld).invert(); // monde -> repère du PNJ
    const box = new THREE.Box3(), v = new THREE.Vector3();
    let bones = 0;
    root.traverse((o) => { if (o.isBone) { box.expandByPoint(v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv)); bones++; } });
    if (!bones) box.setFromObject(root).applyMatrix4(inv); // modèle sans squelette
    const h = box.max.y - box.min.y;
    if (!(h > 0.3 && isFinite(h))) return; // mesure incohérente : on garde la zone par défaut
    const lo = box.min.y - 0.05, hi = box.max.y + 0.1; // marge sous les pieds et au-dessus de la tête
    hitEl.setAttribute("radius", radius);
    hitEl.setAttribute("height", hi - lo);
    hitEl.setAttribute("position", `0 ${(lo + hi) / 2} 0`);
  }

  // ---- PNJ d'ambiance (décor vivant) : définis dans le scénario > ambient ----
  const ambientHTML = (a, i) => {
    const c = a.color || "#6b7a99";
    return `
    <a-entity class="ambient" id="amb-${i}" position="${a.pos.join(" ")}" rotation="0 ${a.rotY || 0} 0">
      <a-entity class="amb-fallback">
        ${B(-0.1, 0.45, 0, 0.14, 0.9, 0.16, "#2b3a55")}${B(0.1, 0.45, 0, 0.14, 0.9, 0.16, "#2b3a55")}
        ${B(0, 1.2, 0, 0.42, 0.6, 0.22, c)}${B(-0.28, 1.2, 0, 0.1, 0.55, 0.12, c)}${B(0.28, 1.2, 0, 0.1, 0.55, 0.12, c)}
        <a-sphere position="0 1.65 0" radius="0.13" material="color: #e0b48a; shader: flat"></a-sphere>
      </a-entity>
      <a-entity class="amb-model"></a-entity>
      ${a.lines ? `<a-cylinder class="clickable amb-hit" position="0 ${(a.height >= 0.5 ? a.height : 1.75) / 2} 0" radius="0.45" height="${a.height >= 0.5 ? a.height : 1.75}" material="opacity: 0; transparent: true; depthWrite: false"></a-cylinder>` : ""}
    </a-entity>`;
  };

  // ---- Construction de la scène ----
  const from = params.get("from");
  let spawn = room.spawn, spawnRot = 0;
  const link = params.get("door");
  const entry = from && (room.doors.find((d) => d.to === from && d.link === link) || room.doors.find((d) => d.to === from));
  if (entry) { // on apparaît devant la porte par laquelle on est entré, face à la salle
    const r = (entry.rotation * Math.PI) / 180;
    const dist = entry.spawnDist || 2.4;
    spawn = [entry.position[0] + Math.sin(r) * dist, 0, entry.position[2] + Math.cos(r) * dist];
    spawnRot = entry.rotation + 180;
    if (entry.arrive) { spawn = [entry.arrive[0], 0, entry.arrive[1]]; spawnRot = entry.arrive[2]; } // point d'arrivée imposé
  }

  // Journée avec bureaux des professeurs : la porte AX03 ne s'ouvre plus toute seule, c'est un accès contrôlé
  const profsOpen = room.id === "hall-a" && room.doors.some((d) => d.to === "bureau-profs");
  if (profsOpen) window.HallA.closeDoor(110, 89.5);

  // Hall B : la porte de l'amphi BX30 devient une porte-lien (passage condamné, vantail masqué)
  if (room.id === "hall-b" && room.doors.some((d) => d.to === "bx30")) {
    const HBx = window.HallB;
    HBx.solids.push([HBx.X(207), HBx.Z(461.5), HBx.X(207), HBx.Z(482.5), 0.09]);
    HBx.leaves.forEach((l) => { if (l.px === 207 && l.py === 472) l.hidden = true; });
  }

  if (room.id === "ax12" && sc.video) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<video id="cours" src="${sc.video.src}" preload="auto" crossorigin="anonymous" playsinline webkit-playsinline style="display:none"></video>`
    );
  }
  // Vidéo du tutoriel (atelier 6) et vidéo Hyperplanning (secrétariat)
  if (tuto && room.id === tuto.room)
    document.body.insertAdjacentHTML("beforeend", `<video id="tvid" src="${tuto.video}" preload="auto" crossorigin="anonymous" playsinline webkit-playsinline style="display:none"></video>`);
  if (sc.hyper && room.id === sc.hyper.room)
    document.body.insertAdjacentHTML("beforeend", `<video id="hyper" src="${sc.hyper.src}" preload="auto" crossorigin="anonymous" playsinline webkit-playsinline style="display:none"></video>`);

  document.body.insertAdjacentHTML(
    "beforeend",
    `
    <a-scene
      data-room="${room.id}"
      networked-scene="room: ${room.id}; adapter: easyrtc; audio: ${hasMic}; video: false; debug: true; connectOnLoad: ${!solo}"
      cursor="rayOrigin: mouse"
      raycaster="objects: .clickable"
      background="color: ${room.color}"
      renderer="antialias: true"
    >
      <a-assets>
        <template id="avatar-template">
          <a-entity class="avatar" player-info
            networked-audio-source="positional: true; distanceModel: linear; maxDistance: 15; refDistance: 1; rolloffFactor: 1">
            <a-sphere class="head" scale="0.2 0.22 0.2" material="color: #5985ff; shader: flat"></a-sphere>
            <a-sphere position="-0.07 0.04 -0.17" scale="0.035 0.035 0.035" material="color: #fff; shader: flat"></a-sphere>
            <a-sphere position="0.07 0.04 -0.17" scale="0.035 0.035 0.035" material="color: #fff; shader: flat"></a-sphere>
            <a-cone position="0 -0.55 0" radius-bottom="0.22" radius-top="0.1" height="0.6" material="color: #333; shader: flat"></a-cone>
            <a-entity class="nametag" billboard position="0 0.38 0" utext="width: 1.6; size: 0.13; color: #ffffff"></a-entity>
          </a-entity>
        </template>
      </a-assets>

      <a-light type="ambient" intensity="0.85"></a-light>
      <a-light type="directional" intensity="0.55" position="3 8 4"></a-light>

      <!-- Géométrie de la salle (masquée pendant la vue 360) -->
      <a-entity id="roomgeo">
        ${structureHTML()}
        ${doorsHTML()}
        ${propsHTML()}
      </a-entity>
      ${room.id === "ax12" ? `<a-videosphere id="sphere" src="#cours" visible="false" rotation="0 -90 0"></a-videosphere>` : ""}

      <!-- Joueur : rig + caméra (+ panneau HUD) + mains ; l'entité réseau suit la caméra -->
      <a-entity id="rig" position="${spawn.join(" ")}" rotation="0 ${spawnRot} 0">
        <a-entity id="player" camera look-controls wasd-controls position="0 1.6 0">
          <a-entity id="hud" position="0 -0.1 -1.6"></a-entity>
        </a-entity>
        <a-entity id="laser" laser-controls="hand: right" raycaster="objects: .clickable; far: 12"></a-entity>
        <a-entity hand-controls="hand: left" thumbstick-move></a-entity>
      </a-entity>
      <a-entity id="me"
        player-info="name: ${name.replace(/[";:]/g, "")}; color: ${color}"
        ${solo ? "" : 'networked="template: #avatar-template; attachTemplateToLocal: false"'}
        follow-camera="bounds: ${GLB_ROOMS.includes(room.id) ? hw + 0.3 : hw} ${GLB_ROOMS.includes(room.id) ? hd + 0.3 : hd}"></a-entity>
    </a-scene>`
  );

  NAF.schemas.add({
    template: "#avatar-template",
    components: [
      "position",
      "rotation",
      { component: "player-info", property: "name" },
      { component: "player-info", property: "color" },
    ],
  });

  const sceneEl = document.querySelector("a-scene");
  const geo = document.getElementById("roomgeo");
  const hud = document.getElementById("hud");

  // PNJ d'ambiance de la salle courante (+ guide du tutoriel)
  const ambients = (sc.ambient || []).concat(tuto && tuto.guide ? [tuto.guide] : []);
  ambients.filter((a) => a.room === room.id).forEach((a, i) => {
    geo.insertAdjacentHTML("beforeend", ambientHTML(a, i));
    const e = geo.lastElementChild;
    const m = e.querySelector(".amb-model");
    const hit = e.querySelector(".amb-hit");
    if (hit)
      hit.addEventListener("click", () => {
        if (hudOpen) return;
        talk(a.lines, a.name || "Étudiant", () => { clearHud(); if (a.tutoStep) tutoStepDone(a.tutoStep); });
      });
    if (a.model)
      fitModel(m, a.model, a.height, () => {
        const fb = e.querySelector(".amb-fallback");
        if (fb) fb.remove();
        fitHit(e, m, hit);
      }, a.scale);
  });

  // Sol carrelé (texture générée)
  const floorEl = document.getElementById("floor");
  if (floorEl && (room.id === "hall-a" || room.id === "hall-b")) {
    const c = document.createElement("canvas");
    c.width = 2048; c.height = Math.round((2048 * D) / W);
    (room.id === "hall-a" ? HA : HB).paintFloor(c.getContext("2d"), c.width, c.height);
    floorEl.setAttribute("material", { src: c.toDataURL("image/jpeg", 0.9), roughness: 1 });
  } else if (floorEl && room.id !== "bx30") floorEl.setAttribute("material", { src: tileURL(room.floor), repeat: `${W / 1.2} ${D / 1.2}`, roughness: 1 });

  // ==== Panneaux 3D (fonctionnent en VR et sur ordinateur) ====
  const PW = 2.4, LH = 0.108, CPL = 44;
  let hudOpen = false;

  // Pendant qu'un panneau est ouvert, seuls ses boutons reçoivent les clics
  const setRay = (sel) => {
    sceneEl.setAttribute("raycaster", "objects", sel);
    const l = document.getElementById("laser");
    if (l) l.setAttribute("raycaster", "objects", sel);
  };
  function clearHud() { hud.innerHTML = ""; hudOpen = false; setRay(".clickable"); }

  function makeButton(root, o) {
    const w = o.w || 2.1, h = o.h || 0.17;
    const b = el("a-plane", {
      class: "clickable hudbtn", width: w, height: h,
      position: `${o.x} ${o.y} 0.01`, material: `color: ${o.color || "#34445a"}; shader: flat; depthTest: false`, "hud-order": 102,
    }, root);
    txt(b, o.label, { width: w - 0.12, size: o.size || 0.07, color: "#ffffff", order: 103 });
    b.addEventListener("mouseenter", () => b.setAttribute("material", "color", "#3b7dd8"));
    b.addEventListener("mouseleave", () => b.setAttribute("material", "color", o.color || "#34445a"));
    b.addEventListener("click", (e) => { e.stopPropagation(); o.fn(); });
    return b;
  }

  // opts : { title, body, image, buttons:[{label, fn}], h, dy, extra(root, h) }
  function showPanel(opts) {
    clearHud();
    hudOpen = true;
    setRay(".hudbtn");
    const body = opts.body || "";
    const buttons = opts.buttons || [];
    const lines = body ? body.split("\n").reduce((n, p) => n + Math.max(1, Math.ceil(p.length / CPL)), 0) : 0;
    const imgH = opts.image ? 0.95 : 0;
    const h = opts.h || Math.max(0.9, 0.42 + imgH + (body ? lines * LH + 0.1 : 0) + buttons.length * 0.22 + 0.12);
    hud.setAttribute("position", `0 ${-0.1 + (opts.dy || 0)} -1.6`);

    el("a-plane", { width: PW + 0.04, height: h + 0.04, position: "0 0 -0.005", material: "color: #3b7dd8; shader: flat; depthTest: false", "hud-order": 100 }, hud);
    const root = el("a-entity", {}, hud);
    el("a-plane", { width: PW, height: h, position: "0 0 0", material: "color: #12161d; shader: flat; opacity: 0.95; depthTest: false", "hud-order": 101 }, root);
    txt(root, opts.title || "", { width: 2.2, size: 0.11, color: "#99ccff", y: h / 2 - 0.13, order: 102 });
    if (opts.image)
      el("a-image", { src: opts.image, width: 1.2, height: 0.9, position: `0 ${h / 2 - 0.3 - 0.45} 0.01`, material: "depthTest: false", "hud-order": 102 }, root);
    if (body)
      txt(root, body, {
        width: PW - 0.24, size: 0.085, color: "#ffffff", align: "left", anchor: "left", baseline: "top",
        x: -PW / 2 + 0.12, y: h / 2 - 0.28 - imgH, order: 102,
      });
    buttons.forEach((b, i) => {
      makeButton(root, { x: 0, y: -h / 2 + 0.1 + (buttons.length - 1 - i) * 0.22 + 0.085, label: b.label, fn: b.fn });
    });
    if (opts.extra) opts.extra(root, h);
  }

  const showMsg = (text, title = "Information", after) =>
    showPanel({ title, body: text, buttons: [{ label: "Fermer", fn: () => { clearHud(); if (after) after(); } }] });

  function talk(lines, speaker, onEnd, i = 0) {
    const last = i === lines.length - 1;
    showPanel({
      title: speaker, body: lines[i],
      buttons: [{ label: last ? "Terminer" : "Suivant", fn: () => (last ? (clearHud(), onEnd && onEnd()) : talk(lines, speaker, onEnd, i + 1)) }],
    });
  }

  // Bandeau d'information en haut de l'écran (hors panneaux 3D)
  function banner(text, ms = 15000) {
    let b = document.getElementById("msg-banner");
    if (!b) {
      b = document.createElement("div");
      b.id = "msg-banner";
      b.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:15;max-width:80%;background:#1d3b63;color:#fff;border:2px solid #ffd54a;padding:10px 16px;border-radius:10px;font-weight:600;text-align:center";
      document.body.appendChild(b);
    }
    b.textContent = text;
    clearTimeout(b._t);
    b._t = setTimeout(() => b.remove(), ms);
  }

  // ==== QCM (cfg : { pool, count, passMark, kind }) ====
  function startQcm(cfg) {
    cfg = cfg || { pool: qcm.questions, count: sc.qcm.count, passMark: sc.qcm.passMark, kind: "main" };
    const n = Math.min(cfg.count || cfg.pool.length, cfg.pool.length);
    ask(cfg, shuffle(cfg.pool).slice(0, n), 0, []);
  }

  function ask(cfg, pool, i, results) {
    const q = pool[i];
    const opts = shuffle(q.options.map((t, k) => ({ t, ok: k === q.answer })));
    showPanel({
      title: `${cfg.kind === "tuto" ? "QCM d'entrée · " : ""}Question ${i + 1} / ${pool.length}`,
      body: q.q,
      buttons: opts.map((o, k) => ({
        label: `${"ABCD"[k]}. ${o.t}`,
        fn: () => {
          results.push({ q: q.q, ok: o.ok, good: q.options[q.answer] });
          if (i + 1 < pool.length) ask(cfg, pool, i + 1, results);
          else finishQcm(cfg, results);
        },
      })),
    });
  }

  function finishQcm(cfg, results) {
    const n = results.length;
    const score = results.filter((r) => r.ok).length;
    const pass = score >= cfg.passMark;
    const wrong = results.filter((r) => !r.ok).map((r) => `• ${r.q}\n   Bonne réponse : ${r.good}`).join("\n");
    if (cfg.kind === "tuto") {
      // pas de ligne « Score : x / y » : le suivi enregistre seulement les QCM de cours
      let body = `Bilan : ${score} bonne(s) réponse(s) sur ${n}  (minimum requis : ${cfg.passMark})\n\n`;
      body += pass ? tuto.messages.qcmPass : tuto.messages.qcmFail;
      if (wrong) body += `\n\nÀ revoir :\n${wrong}`;
      if (pass) showPanel({ title: "QCM d'entrée", body, buttons: [{ label: "Entrer dans le bâtiment Pelvoux", fn: finishTutorial }] });
      else showPanel({ title: "QCM d'entrée", body, buttons: [{ label: "Recommencer le QCM", fn: () => startQcm(tutoQcm()) }, { label: "Fermer", fn: clearHud }] });
      return;
    }
    let body = `Score : ${score} / ${n}  (minimum requis : ${cfg.passMark})\n\n`;
    body += pass ? "Bravo, QCM validé !" : "Accès refusé. Relisez vos notes puis réessayez.";
    if (wrong) body += `\n\nÀ revoir :\n${wrong}`;
    if (pass) {
      state.qcmPassed = true; save(); renderMenu();
      showPanel({ title: "Résultat du QCM", body, buttons: [{ label: "Voir mon code d'accès", fn: showCodePanel }] });
    } else {
      showPanel({
        title: "Résultat du QCM", body,
        buttons: [{ label: "Recommencer (nouvelles questions)", fn: () => startQcm() }, { label: "Fermer", fn: clearHud }],
      });
    }
  }

  function showCodePanel() {
    showPanel({
      title: "Accès autorisé",
      body: `Votre code d'accès : ${sc.qcm.code}`,
      buttons: [{ label: "Saisir le code sur la porte", fn: () => showKeypad() }, { label: "Fermer", fn: clearHud }],
    });
  }

  // Digicode : par défaut celui de la salle informatique ; cfg = { title, code, onOk } pour un autre usage
  function showKeypad(cfg) {
    cfg = cfg || {
      title: "Digicode - salle informatique", code: sc.qcm && sc.qcm.code,
      onOk: () => {
        state.codeOk = true; save(); renderMenu();
        showPanel({
          title: "Code correct",
          body: "La porte de la salle informatique s'ouvre.",
          buttons: [{ label: "Entrer", fn: () => { clearHud(); goTo("salle-info"); } }],
        });
      },
    };
    const len = String(cfg.code).length;
    let entered = "";
    let disp;
    const fmt = () => entered.padEnd(len, "-").split("").join(" ");
    const press = (k) => {
      if (k === "C") entered = "";
      else if (k === "OK") {
        if (entered === String(cfg.code)) { cfg.onOk(); return; }
        entered = "";
        disp.setAttribute("utext", { value: "Code incorrect", color: "#ff6b6b" });
        setTimeout(() => { if (disp.parentNode) disp.setAttribute("utext", { value: fmt(), color: "#ffffff" }); }, 1200);
        return;
      } else if (entered.length < len) entered += k;
      disp.setAttribute("utext", { value: fmt(), color: "#ffffff" });
    };
    showPanel({
      title: cfg.title, h: 2.0,
      extra: (root, h) => {
        disp = txt(root, fmt(), { width: 3.2, size: 0.2, color: "#ffffff", y: h / 2 - 0.4, order: 102 });
        ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"].forEach((k, i) => {
          makeButton(root, {
            x: ((i % 3) - 1) * 0.55, y: h / 2 - 0.75 - Math.floor(i / 3) * 0.27,
            w: 0.5, h: 0.22, label: k, size: 0.13, fn: () => press(k),
          });
        });
        makeButton(root, { x: 0, y: -h / 2 + 0.14, w: 1.2, h: 0.17, label: "Fermer", fn: clearHud });
      },
    });
  }

  function openAccess() {
    if (!state.qcmPassed) {
      showPanel({
        title: "Salle informatique - accès verrouillé", body: sc.messages.qcmIntro,
        buttons: [{ label: "Commencer le QCM", fn: () => startQcm() }, { label: "Fermer", fn: clearHud }],
      });
    } else showCodePanel();
  }

  // ==== PNJ principal : apparaît dans sa salle quand son déclencheur est atteint ====
  // (scenario.json : vidéo terminée en AX12 ; scenario-s2.json : QR code scanné dans le hall A ;
  //  mardi : emploi du temps consulté, PNJ à la sortie du secrétariat)
  const npcRoom = npcCfg ? npcCfg.room || "ax12" : null;
  const npcTrigger = npcCfg ? npcCfg.trigger || "videoDone" : null;
  let npcEl = null;
  let npcTalk = null;
  function spawnNpc(pop) {
    if (!npcCfg || npcEl || room.id !== npcRoom || !state[npcTrigger] || state.npcDone) return;
    geo.insertAdjacentHTML("beforeend", npcHTML);
    npcEl = geo.lastElementChild;
    if (pop) npcEl.setAttribute("animation__pop", "property: scale; from: 0.01 0.01 0.01; to: 1 1 1; dur: 600; easing: easeOutBack");
    // Modèle 3D : ajusté à la taille voulue, pieds au sol. Si le fichier est absent, la figurine reste.
    const modelEl = npcEl.querySelector("#npc-model");
    if (modelEl)
      fitModel(modelEl, npcCfg.model, npcCfg.height, () => {
        const fb = npcEl && npcEl.querySelector("#npc-fallback");
        if (fb) fb.remove();
        if (npcEl) fitHit(npcEl, modelEl, npcEl.querySelector(".npc-hit"));
      });
    npcTalk = () => {
      if (hudOpen) return;
      talk(npcCfg.lines, npcCfg.name, () => {
        state.npcDone = true; save();
        if (npcEl) { npcEl.remove(); npcEl = null; }
        renderMenu();
      });
    };
    npcEl.addEventListener("click", npcTalk);
  }

  // ==== Bureaux des professeurs : portes à identifier ====
  function onOffice(o) {
    if (!o) return;
    if (!o.combe) return showMsg(o.msg, o.name);
    if (state.missionDone) return showMsg(sc.messages.combeAgain, o.name);
    talk(o.lines, o.name, () => {
      state.missionDone = true; save(); renderMenu();
      showMsg(sc.messages.missionEnd, "Fin de la mission du jour");
    });
  }

  // ==== QR code : effets du scan (réel, ou simulé par le menu de démonstration) ====
  function onQrScanned() {
    state.qrOk = true; save(); renderMenu();
    spawnNpc(true);
    showMsg(sc.messages.qrScanned, "QR code reconnu");
  }

  // ==== Salle AX12 : vidéo 360 et PNJ ====
  let demoVideoEnd = null;
  if (room.id === "ax12" && sc.video) {
    const vid = document.getElementById("cours");
    const board = document.getElementById("board");
    const statusEl = document.getElementById("board-status");
    const sphere = document.getElementById("sphere");
    let is360 = false;

    const setStatus = () => {
      let t;
      if (state.videoDone) t = "Vidéo terminée";
      else if (vid.error) t = `Vidéo à fournir : ${sc.video.src}`;
      else {
        const p = vid.duration ? Math.floor((100 * vid.currentTime) / vid.duration) : 0;
        t = `Cliquez sur l'écran pour lancer / mettre en pause (${p} %)`;
      }
      statusEl.setAttribute("utext", "value", t);
    };

    function set360(on) {
      is360 = on;
      sphere.setAttribute("visible", on);
      geo.setAttribute("visible", !on);
      if (on) {
        vid.play().catch(() => {});
        showPanel({
          title: "Vue 360°", dy: -0.75,
          body: "Regardez autour de vous.",
          buttons: [{ label: "Quitter la vue 360°", fn: () => set360(false) }],
        });
      } else clearHud();
    }

    function onVideoEnded() {
      if (state.videoDone) return;
      state.videoDone = true; save();
      if (is360) set360(false);
      setStatus(); renderMenu(); spawnNpc();
      showMsg(sc.messages.videoDone, "Cours terminé");
    }
    demoVideoEnd = onVideoEnded;

    ["timeupdate", "loadedmetadata", "error"].forEach((ev) => vid.addEventListener(ev, setStatus));
    vid.addEventListener("ended", onVideoEnded);
    board.addEventListener("click", () => {
      if (hudOpen) return;
      if (vid.error) return showMsg(`Le fichier vidéo est introuvable : ${sc.video.src}\n\nPlacez-le dans le dossier assets/ (ou utilisez l'outil de démonstration du menu).`, "Vidéo");
      if (vid.paused) vid.play().catch(() => {}); else vid.pause();
    });
    document.getElementById("btn360").addEventListener("click", () => {
      if (hudOpen) return;
      if (vid.error) return showMsg("Vidéo indisponible pour le moment.", "Vidéo");
      set360(true);
    });
    setStatus();
    spawnNpc();
  }

  // ==== Salle informatique : indice ====
  if (room.id === "salle-info") {
    document.getElementById("photo").addEventListener("click", () => {
      if (hudOpen) return;
      showPanel({
        title: "Photographie du robot disparu", image: "/assets/robot.svg", body: sc.messages.photo,
        buttons: [{
          label: "Continuer",
          fn: () => {
            if (!state.photoFound) {
              state.photoFound = true; state.missionDone = true; save(); renderMenu();
              const b = document.getElementById("beacon");
              if (b) b.remove();
            }
            showMsg(sc.messages.missionEnd, "Fin de la mission du jour");
          },
        }],
      });
    });
  }

  // ==== Tutoriel : 6 ateliers puis QCM d'entrée ====
  const tutoQcm = () => ({ pool: tuto.qcm.questions, count: tuto.qcm.questions.length, passMark: tuto.qcm.passMark, kind: "tuto" });
  const tutoActive = () => !!tuto && !state.tutoDone;
  const curStep = () => { for (let i = 1; i <= 6; i++) if (!state["tuto" + i]) return i; return 7; };

  function tutoStepDone(n) {
    if (!tutoActive() || curStep() !== n) return false;
    state["tuto" + n] = true; save(); paintTuto(); renderMenu();
    if (n === 6) setTimeout(() => showPanel({ title: "Tutoriel", body: tuto.messages.qcmIntro, buttons: [{ label: "Commencer le QCM d'entrée", fn: () => startQcm(tutoQcm()) }] }), 300);
    else if (tuto.messages["step" + n]) banner(tuto.messages["step" + n], 5000);
    return true;
  }
  const tutoOrder = () => showMsg(tuto.messages.order.replace("{n}", curStep()), "Tutoriel");

  function finishTutorial() {
    state.tutoDone = true; save();
    localStorage.setItem(TKEY, "1");
    renderMenu(); clearHud();
    goTo(dayStart, null, true);
  }

  // Couleurs des ateliers : gris = à venir, jaune = en cours, vert = fait
  function paintTuto() {
    if (!(tuto && room.id === tuto.room)) return;
    const cur = curStep();
    const c = (i) => (state["tuto" + i] || state.tutoDone ? "#2ecc71" : cur === i ? "#ffd54a" : "#9aa3ad");
    const paint = (id, i, prop = "material") => { const e = document.getElementById(id); if (e) e.setAttribute(prop, "color", c(i)); };
    paint("t1-ring", 1); paint("t2-box", 2); paint("t3-ball", 3); paint("t4-board", 4); paint("t5-mark", 5); paint("t6-frame", 6);
  }

  if (tuto && room.id === tuto.room) {
    const done = state.tutoDone;
    const vid = document.getElementById("tvid");
    const status = document.getElementById("t6-status");
    let vidEnded = false;
    const setT6 = () => {
      let t = "Cliquez sur l'écran pour lancer / mettre en pause";
      if (vid.error) t = "Vidéo de démonstration à fournir : " + tuto.video;
      else if (vidEnded || state.tuto6 || done) t = "Vidéo terminée";
      else if (vid.duration) t += ` (${Math.floor((100 * vid.currentTime) / vid.duration)} %)`;
      status.setAttribute("utext", "value", t);
    };
    ["timeupdate", "loadedmetadata", "error"].forEach((ev) => vid.addEventListener(ev, setT6));
    vid.addEventListener("ended", () => {
      vidEnded = true; setT6();
      if (curStep() === 6) showPanel({
        title: "Atelier 6 · Le bouton Aide", body: tuto.messages.help,
        buttons: [{ label: "J'ai compris, je sais où le trouver", fn: () => { clearHud(); tutoStepDone(6); } }],
      });
    });
    document.getElementById("t6-video").addEventListener("click", () => {
      if (hudOpen) return;
      if (vid.error) { if (curStep() === 6) { vidEnded = true; tutoStepDone(6); } return showMsg("La vidéo de démonstration n'est pas encore installée (" + tuto.video + ").", "Vidéo"); }
      if (curStep() < 6) return tutoOrder();
      if (vid.paused) vid.play().catch(() => {}); else vid.pause();
    });
    // cliquer sur le vrai bouton « Aide » (ordinateur) valide aussi l'atelier 6, une fois la vidéo vue
    document.addEventListener("click", (e) => {
      if (e.target && e.target.id === "help-btn" && vidEnded && curStep() === 6) { clearHud(); tutoStepDone(6); }
    });
    document.getElementById("t3-ball").addEventListener("click", () => {
      if (hudOpen) return;
      if (curStep() === 3) tutoStepDone(3); else if (curStep() < 3) tutoOrder();
    });
    document.getElementById("t4-board").addEventListener("click", () => {
      if (hudOpen) return;
      if (curStep() < 4) return tutoOrder();
      showPanel({ title: "Panneau d'information", body: tuto.messages.board, buttons: [{ label: "Fermer", fn: () => { clearHud(); tutoStepDone(4); } }] });
    });
    setT6(); paintTuto();
    // QCM interrompu (page rechargée) : on le relance
    if (!done && curStep() === 7) setTimeout(() => showPanel({ title: "Tutoriel", body: tuto.messages.qcmIntro, buttons: [{ label: "Commencer le QCM d'entrée", fn: () => startQcm(tutoQcm()) }] }), 800);
  }

  // ==== BX30 : module Genially ====
  function showGenially() {
    const g = sc.genially;
    showPanel({
      title: g.title, body: g.body,
      buttons: [
        { label: "Ouvrir le module Genially", fn: () => { window.open(g.url, "_blank", "noopener"); } },
        { label: "J'ai terminé le module", fn: () => (g.code ? showKeypad({ title: "Code final du module", code: g.code, onOk: finishGenially }) : finishGenially()) },
        { label: "Fermer", fn: clearHud },
      ],
    });
  }
  function finishGenially() {
    if (!state.geniallyDone) { state.geniallyDone = true; save(); renderMenu(); }
    showMsg(sc.genially.done, "Cours 0 terminé");
  }
  if (sc.genially && room.id === sc.genially.room) {
    document.getElementById("gen-screen").addEventListener("click", () => { if (!hudOpen) showGenially(); });
  }

  // ==== Secrétariat : vidéo Hyperplanning puis emploi du temps ====
  let hyperDemoEnd = null;
  if (sc.hyper && room.id === sc.hyper.room) {
    const hc = sc.hyper;
    const hv = document.getElementById("hyper");
    const hs = document.getElementById("hyper-status");
    const hb = document.getElementById("hyper-btn");
    const setH = () => {
      let t = "Cliquez sur l'écran pour lancer / mettre en pause";
      if (hv.error) t = "Vidéo à fournir : " + hc.src;
      else if (state.hyperWatched) t = "Vidéo terminée";
      else if (hv.duration) t += ` (${Math.floor((100 * hv.currentTime) / hv.duration)} %)`;
      hs.setAttribute("utext", "value", t);
      hb.setAttribute("visible", !!state.hyperWatched);
    };
    const onHyperEnded = () => {
      if (state.hyperWatched) return;
      state.hyperWatched = true; save(); setH(); renderMenu();
      showMsg(hc.watched, "Hyperplanning");
    };
    hyperDemoEnd = onHyperEnded;
    ["timeupdate", "loadedmetadata", "error"].forEach((ev) => hv.addEventListener(ev, setH));
    hv.addEventListener("ended", onHyperEnded);
    document.getElementById("hyper-screen").addEventListener("click", () => {
      if (hudOpen) return;
      if (hv.error) return showMsg(`Le fichier vidéo est introuvable : ${hc.src}`, "Vidéo");
      if (hv.paused) hv.play().catch(() => {}); else hv.pause();
    });
    hb.addEventListener("click", () => {
      if (hudOpen || !state.hyperWatched) return;
      showPanel({
        title: hc.timetableTitle, body: hc.timetable,
        buttons: [{
          label: hc.timetableButton,
          fn: () => {
            clearHud();
            if (!state.hyperDone) { state.hyperDone = true; save(); renderMenu(); spawnNpc(true); }
          },
        }],
      });
    });
    setH();
  }

  // ==== Affiche sur la porte d'AX12 (mardi) ====
  function showPoster() {
    const c = sc.poster;
    const active = state.npcDone && !state.ax12Found;
    showPanel({
      title: c.title, body: c.body,
      buttons: [{
        label: "Fermer",
        fn: () => {
          clearHud();
          if (!active) return;
          state.ax12Found = true; state.missionDone = true; save(); renderMenu();
          showMsg(sc.messages.missionEnd, "Fin de la mission du jour");
        },
      }],
    });
  }

  // ==== Écran institutionnel et minuteur (lundi) ====
  const paintTv = () => {
    const s = document.getElementById("tv-screen");
    if (!s) return;
    const on = !!state.screenOn;
    s.setAttribute("material", "color", on ? "#0b3d91" : "#101318");
    document.getElementById("tv-text").setAttribute("utext", { value: on ? "NOUVEAU MESSAGE" : "Écran d'information", color: on ? "#ffffff" : "#8aa0b8", size: on ? 0.13 : 0.1 });
    document.getElementById("tv-sub").setAttribute("utext", { value: on ? "Cliquez pour lire" : "UFR ST · Bâtiment Pelvoux", color: on ? "#ffd54a" : "#8aa0b8" });
  };
  if (sc.screen && room.id === sc.screen.room) {
    paintTv();
    document.getElementById("tv-screen").addEventListener("click", () => {
      if (hudOpen) return;
      if (!state.screenOn) return showMsg("L'écran est en veille pour le moment.", "Écran d'information");
      talk(sc.screen.lines, sc.screen.title, () => {
        clearHud();
        if (!state.welcomeSeen) { state.welcomeSeen = true; state.welcomeAt = state.playSec || 0; save(); renderMenu(); }
      });
    });
  }
  function screenTick() { // une fois par seconde, seulement quand la page est visible et le tutoriel terminé
    if (!sc.screen || tutoActive() || room.id === (tuto && tuto.room) || document.visibilityState !== "visible") return;
    state.playSec = (state.playSec || 0) + 1;
    if (state.playSec % 5 === 0) save();
    if (!state.screenOn && state.playSec >= sc.screen.afterSec) {
      state.screenOn = true; save(); paintTv(); renderMenu();
      banner(sc.screen.banner);
    }
    if (state.welcomeSeen && !state.missionDone && !hudOpen && state.playSec >= (state.welcomeAt || 0) + sc.screen.endAfterSec) {
      state.missionDone = true; save(); renderMenu();
      showMsg(sc.messages.missionEnd, "Fin de la mission du jour");
    }
    // l'écran clignote tant que le message n'est pas lu
    const s = document.getElementById("tv-screen");
    if (s && state.screenOn && !state.welcomeSeen) s.setAttribute("material", "color", state.playSec % 2 ? "#0b3d91" : "#1c64d6");
  }
  if (sc.screen) setInterval(screenTick, 1000);

  // ==== Détection par la position (ateliers 1 et 2, PNJ qui interpelle, affiche) ====
  const pv = new THREE.Vector3(), cd = new THREE.Vector3(), tv = new THREE.Vector3();
  let gazeMs = 0, autoTalked = !!state.npcDone, posterAuto = false;
  setInterval(() => {
    const cam = sceneEl.camera;
    if (!cam || hudOpen) return;
    cam.getWorldPosition(pv);
    if (tuto && room.id === tuto.room && tutoActive()) {
      const n = curStep();
      if (n === 1 && Math.hypot(pv.x + 5, pv.z + 3.5) < 0.85) tutoStepDone(1);
      if (n === 2) {
        cam.getWorldDirection(cd);
        tv.set(8.85, 1.9, -1.7).sub(pv).normalize();
        if (cd.dot(tv) > 0.97) gazeMs += 150; else gazeMs = 0;
        if (gazeMs >= 800) tutoStepDone(2);
      }
    }
    if (npcEl && !autoTalked && npcCfg.autoTalk && npcTalk && npcEl.object3D.position.distanceTo(pv) < 3.2) { autoTalked = true; npcTalk(); }
    if (sc.poster && room.id === sc.poster.room && state.npcDone && !state.ax12Found && !posterAuto) {
      for (const p of document.querySelectorAll(".poster-g"))
        if (Math.hypot(+p.dataset.px - pv.x, +p.dataset.pz - pv.z) < 3.0) { posterAuto = true; showPoster(); break; }
    }
  }, 150);

  // ==== Portes ====
  const fade = document.getElementById("fade");
  async function goTo(id, doorLink, force) {
    data = await fetchRooms();
    const target = byId()[id];
    if (!force && id !== dayStart && target.count >= target.capacity) {
      alert(`${target.name} est complète (${target.count}/${target.capacity}).`);
      return;
    }
    fade.style.opacity = 1;
    setTimeout(() => { location.search = nav(id, room.id, doorLink ? `&door=${doorLink}` : ""); }, 380);
  }

  function onDoor(to, doorLink) {
    if ((sc.lockedRooms || []).includes(to)) {
      const m = (sc.messages.locked && sc.messages.locked[to]) || sc.messages.closedToday;
      return showMsg(m, "Porte fermée");
    }
    const gate = roomGate[to];
    if (gate && !gates[gate]()) {
      if (gate === "videoDone") showMsg(sc.messages.needVideo, "Porte fermée");
      else if (gate === "qrOk") showMsg(sc.messages.needQr, "Porte verrouillée");
      else if (gate === "tutoDone") showMsg((sc.messages && sc.messages.needTuto) || tuto.messages.needTuto, "Porte fermée");
      else openAccess();
      return;
    }
    goTo(to, doorLink);
  }

  sceneEl.addEventListener("click", (ev) => {
    if (hudOpen) return;
    if (ev.target.closest && ev.target.closest(".poster")) return showPoster();
    const office = ev.target.closest && ev.target.closest(".office");
    if (office) return onOffice((sc.offices || [])[+office.dataset.office]);
    const door = ev.target.closest && ev.target.closest(".door");
    if (!door) return;
    const RWc = { "hall-a": window.HallA, "hall-b": window.HallB }[room.id];
    if (RWc) { // il faut être devant la porte (pas de clic à travers les murs)
      const me = new THREE.Vector3(), o = door.object3D;
      document.getElementById("player").object3D.getWorldPosition(me);
      if (me.y > 3.6) return; // depuis l'étage, pas de clic sur les portes du rez-de-chaussée
      const front = { x: o.position.x + Math.sin(o.rotation.y) * 0.4, z: o.position.z + Math.cos(o.rotation.y) * 0.4 };
      if (Math.hypot(me.x - front.x, me.z - front.z) > 8 || RWc.blocked(me, front)) return;
    }
    onDoor(door.dataset.to, door.dataset.link);
  });

  // ---- État de la connexion réseau ----
  let status = solo ? "Salle individuelle" : "Connexion en cours…";
  let connected = false;
  document.body.addEventListener("connected", (ev) => {
    connected = true;
    status = "Connecté";
    console.log("[NAF] connecté", ev.detail);
    renderMenu();
  });
  if (!solo) setTimeout(() => {
    if (connected) return;
    if (hasMic) {
      console.warn("[NAF] pas de connexion après 10 s : nouvel essai sans audio");
      location.search = nav(room.id, from, "&audio=0");
    } else {
      status = "Connexion impossible : voir la console (F12) et le terminal";
      renderMenu();
    }
  }, 10000);

  // ---- Menu : objectif, navigation, outils de démonstration ----
  // Chaîne d'objectifs : le premier état atteint (en partant de la fin) donne l'objectif affiché
  const chain = sc.chain || [["missionDone", "done"], ["codeOk", "code"], ["qcmPassed", "qcm"], ["npcDone", "npc"], ["videoDone", "video"]];
  const objective = () => {
    if (tutoActive()) { const n = curStep(); return n <= 6 ? tuto.steps[n - 1].obj : tuto.qcmObj; }
    const hit = chain.find(([k]) => state[k]);
    return sc.objectives[hit ? hit[1] : "start"];
  };
  const hasQr = chain.some(([k]) => k === "qrOk");

  const menu = document.getElementById("menu");
  function renderMenu() {
    menu.innerHTML =
      `<h3>${room.name}</h3><div style="font-size:12px;opacity:.85;margin-bottom:6px">${name} - ${status}</div>` +
      `<div class="goal"><b>Objectif :</b> ${objective()}</div>` +
      data.rooms
        .map((r) => {
          const here = r.id === room.id;
          const locked = lockedTo(r.id) || (tutoActive() && !here);
          const full = !here && r.count >= r.capacity;
          return `<button data-id="${r.id}" class="${here ? "current" : ""}" ${locked || full ? "disabled" : ""}>
            <span>${r.name}</span><span>${lockedTo(r.id) ? "verrouillée" : `${r.count}/${r.capacity}`}</span></button>`;
        })
        .join("") +
      `<div id="hint">ZQSD/WASD + souris. Cliquez sur les portes, le PNJ, l'écran et les boutons.${hasMic || solo ? "" : "<br>Micro indisponible : vous entendez les autres mais ne parlez pas."}<br><a href="#" id="rename" style="color:#9cf">Changer de pseudo</a></div>` +
      `<div class="demo">Démo :
        ${demoVideoEnd && !state.videoDone ? `<button id="d-video">Simuler la fin de la vidéo</button>` : ""}
        ${hyperDemoEnd && !state.hyperWatched ? `<button id="d-hyper">Simuler la fin de la vidéo Hyperplanning</button>` : ""}
        ${sc.screen && !tutoActive() && !state.welcomeSeen ? `<button id="d-time">Avancer le minuteur de 3 minutes</button>` : ""}
        ${tutoActive() ? `<button id="d-tuto">Passer le tutoriel</button>` : ""}
        ${hasQr && !state.qrOk ? `<button id="d-qr">Simuler le scan du QR code</button>` : ""}
        <button id="d-reset">Réinitialiser la progression</button></div>`;

    const rename = document.getElementById("rename");
    if (rename) {
      rename.onclick = (e) => {
        e.preventDefault();
        const n = prompt("Votre pseudo ?", name);
        if (n) { localStorage.setItem("vr-name", n.slice(0, 20)); location.reload(); }
      };
    }
    const dv = document.getElementById("d-video");
    if (dv) dv.onclick = () => demoVideoEnd();
    const dh = document.getElementById("d-hyper");
    if (dh) dh.onclick = () => hyperDemoEnd();
    const dt = document.getElementById("d-time");
    if (dt) dt.onclick = () => { state.playSec = (state.playSec || 0) + 180; save(); };
    const dtu = document.getElementById("d-tuto");
    if (dtu) dtu.onclick = () => { for (let i = 1; i <= 6; i++) state["tuto" + i] = true; state.tutoDone = true; save(); localStorage.setItem(TKEY, "1"); goTo(dayStart, null, true); };
    const dq = document.getElementById("d-qr");
    if (dq) dq.onclick = () => onQrScanned();
    document.getElementById("d-reset").onclick = () => {
      localStorage.removeItem(SKEY);
      localStorage.removeItem(TKEY);
      location.search = nav(tuto ? tuto.room : dayStart);
    };
    menu.querySelectorAll("button[data-id]").forEach((b) => {
      b.onclick = () => b.dataset.id !== room.id && goTo(b.dataset.id);
    });
    document.querySelectorAll(".door").forEach((d) => {
      const r = byId()[d.dataset.to];
      const label = d.querySelector(".door-label");
      if (label) label.setAttribute("utext", "value", doorLabel(r));
      const slab = d.querySelector(".slab");
      if (slab) {
        const real = REAL.includes(room.id);
        slab.setAttribute("color", lockedTo(r.id) ? (real ? "#8a5a5a" : "#5a2d2d") : real ? DOOR_COLOR : "#2d3a4a");
      }
    });
  }
  renderMenu();
  setInterval(async () => { data = await fetchRooms(); renderMenu(); }, 5000);

  // PNJ principal hors AX12 (ex. L3 dans le hall A en semaine 2, guide du mardi dans le hall B) + retour du scan de QR code
  spawnNpc(qrResult === "ok");
  if (qrResult === "ok") showMsg(sc.messages.qrScanned, "QR code reconnu");
  else if (qrResult === "again") showMsg(sc.messages.qrAgain || "QR code déjà validé.", "QR code");
  else if (qrResult === "invalid") showMsg(sc.messages.qrInvalid || "QR code invalide.", "QR code");

  // Message d'accueil du jour (mardi : invitation à rejoindre BX30), une seule fois
  if (sc.intro && !tutoActive() && !state[sc.intro.flag] && !qrResult) {
    setTimeout(() => showPanel({
      title: sc.intro.title, body: sc.intro.body,
      buttons: [{ label: sc.intro.button || "OK", fn: () => { clearHud(); state[sc.intro.flag] = true; save(); renderMenu(); } }],
    }), 700);
  }
})();