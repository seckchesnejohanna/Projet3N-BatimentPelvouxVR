// Supervision : reçoit l'avancement des étudiants (/suivi) et l'envoie au tableau de bord (/admin).
// Espaces de noms séparés pour ne pas perturber EasyRTC.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const STEPS = ["videoDone", "npcDone", "qrOk", "qcmPassed", "codeOk", "photoFound", "missionDone"];
const MAX_RECORDS = 1000;

module.exports = function attachSupervision(io, adminKey, dir = __dirname) {
  // Enregistrement dans data/suivi.json (données personnelles : ce dossier n'est jamais servi au navigateur)
  const file = path.join(dir, "data", "suivi.json");
  // un fichier illisible arrête le serveur plutôt que d'être écrasé
  const saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  const players = new Map((saved.players || []).map((p) => [p.uid, { ...p, online: false }])); // uid = numéro étudiant
  let emails = saved.emails || {};
  let notes = saved.notes || "";
  const admin = io.of("/admin");
  const suivi = io.of("/suivi");
  const text = (v, n) => String(v == null ? "" : v).slice(0, n);
  const helps = saved.helps || []; // demandes d'aide
  let nextHelp = helps.reduce((n, h) => Math.max(n, h.id), 0) + 1;
  let saving = null;
  const write = () => {
    clearTimeout(saving); saving = null;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(`${file}.tmp`, JSON.stringify({ players: snapshot(), helps, emails, notes }));
    fs.renameSync(`${file}.tmp`, file);
  };
  const persist = () => { if (!saving) saving = setTimeout(write, 3000); };
  ["SIGINT", "SIGTERM"].forEach((sig) => process.once(sig, () => { if (saving) write(); process.exit(0); }));
  const snapshot = () => [...players.values()].map(({ socketId, ...p }) => p);
  const sendHelps = () => { persist(); admin.to("admins").emit("admin:helps", helps); };
  // la réponse est renvoyée jusqu'à accusé de réception (l'étudiant peut être en train de changer de salle)
  const deliver = (s) => helps
    .filter((h) => h.uid === s.data.uid && h.done && !h.delivered)
    .forEach((h) => s.emit("help:reply", h.reply, () => { h.delivered = true; persist(); }));

  let pending = null; // au plus un envoi par seconde, même avec 150 étudiants
  const publish = () => {
    persist();
    if (!pending) pending = setTimeout(() => { pending = null; admin.emit("admin:snapshot", snapshot()); }, 1000);
  };

  suivi.on("connection", (s) => {
    s.on("player:update", (d) => {
      if (!d || typeof d !== "object") return;
      const uid = text(d.uid, 20).toUpperCase();
      if (!/^[A-Z0-9]{4,20}$/.test(uid) || (!players.has(uid) && players.size >= MAX_RECORDS)) return;
      s.data.uid = uid;
      s.join(`room:${text(d.room, 30)}`);
      const state = {};
      STEPS.forEach((k) => { state[k] = !!(d.state && d.state[k]); });
      const old = players.get(uid) || { stepTimes: {}, qcmHistory: [] };
            const stepTimes = { ...old.stepTimes };
      STEPS.forEach((k) => {
        const key = `${text(d.day, 3)}:${k}`;
        if (state[k] && !stepTimes[key]) stepTimes[key] = Date.now();
      });
      const qcmHistory = old.qcmHistory.slice(-49);
      const at = Number(d.qcmAt) || 0; // identifie un essai
      if (at && !qcmHistory.some((q) => q.at === at)) qcmHistory.push({ score: text(d.qcmScore, 12), day: text(d.day, 3), at });
      const today = new Date().toLocaleDateString("sv-SE"); // AAAA-MM-JJ
      const dates = old.dates || [];
      const mine = qcmHistory.filter((q) => q.day === text(d.day, 3));
      players.set(uid, {
        stepTimes, qcmHistory,
        dates: dates.includes(today) ? dates : [...dates, today],
        uid, socketId: s.id, online: true,
        name: text(d.name, 20) || "Invité",
        room: text(d.room, 30), day: text(d.day, 3),
        state,
        qcmScore: mine.length ? mine[mine.length - 1].score : "",
        attempts: mine.length,
        updatedAt: Date.now(),
      });
      publish();
      deliver(s);
    });
    s.on("help:new", (d, reply) => {
      const p = players.get(s.data.uid);
      const done = (ok, info) => typeof reply === "function" && reply({ ok, info });
      if (!p || !d) return done(false, "Réessayez dans quelques secondes.");
      if (helps.some((h) => h.uid === p.uid && !h.done)) return done(false, "Votre demande précédente est encore en attente.");
      if (helps.length >= MAX_RECORDS) return done(false, "Trop de demandes.");
      helps.push({ id: nextHelp++, uid: p.uid, name: p.name, room: p.room, category: text(d.category, 30), message: text(d.message, 300).trim(), at: Date.now(), done: false, reply: "" });
      done(true, "Demande envoyée au professeur.");
      sendHelps();
    });
    s.on("disconnect", () => {
      const p = players.get(s.data.uid);
      if (p && p.socketId === s.id) { p.online = false; publish(); }
    });
  });

  const hash = (v) => crypto.createHash("sha256").update(String(v)).digest();
  admin.on("connection", (s) => {
    let fails = 0;
    s.on("admin:auth", (key, reply) => {
      const ok = crypto.timingSafeEqual(hash(key), hash(adminKey));
      if (typeof reply === "function") reply({ ok });
      if (ok) { s.data.ok = true; s.join("admins"); s.emit("admin:snapshot", snapshot()); s.emit("admin:helps", helps); s.emit("admin:emails", emails); }
      else if (++fails >= 5) s.disconnect(true);
    });
    s.on("admin:help-reply", (d) => {
      const h = s.data.ok && d && helps.find((x) => x.id === d.id);
      if (!h || h.done) return;
      h.done = true;
      h.reply = text(d.reply, 300).trim() || "Votre demande a été prise en charge.";
      const p = players.get(h.uid);
      const target = p && suivi.sockets.get(p.socketId);
      if (target) deliver(target);
      sendHelps();
    });
    s.on("admin:emails", (list) => {
      if (!s.data.ok || !Array.isArray(list)) return;
      emails = {};
      list.slice(0, MAX_RECORDS).forEach((x) => {
        const num = text(x && x[0], 20).toUpperCase(), mail = text(x && x[1], 100);
        if (/^[A-Z0-9]{4,20}$/.test(num) && /^[^\s@,;?&]+@[^\s@,;?&]+$/.test(mail)) emails[num] = mail;
      });
      persist();
      admin.to("admins").emit("admin:emails", emails);
    });
    // Fiche réponse : lue dans les fichiers du jeu, envoyée aux seuls admins
    s.on("admin:answers", (reply) => {
      if (!s.data.ok || typeof reply !== "function") return;
      const load = (f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch (e) { return null; } };
      const weeks = fs.readdirSync(dir).filter((f) => /^scenario(-s\d+)?\.json$/.test(f)).sort().map((f) => {
        const sc = load(f) || {};
        return {
          week: (f.match(/\d+/) || ["1"])[0],
          code: sc.qcm && sc.qcm.code, passMark: sc.qcm && sc.qcm.passMark,
          offices: (sc.offices || []).filter((o) => o.combe).map((o) => o.name),
        };
      });
      const qr = load("qr-codes.json");
      reply({
        weeks, notes,
        questions: ((load("qcm.json") || {}).questions || []).map((q) => ({ q: q.q, good: q.options[q.answer] })),
        qr: Object.entries((qr && qr.tokens) || {}).map(([token, t]) => ({ label: t.label, url: `/qr/${token}` })),
      });
    });
    s.on("admin:notes", (value, reply) => {
      if (!s.data.ok) return;
      notes = text(value, 20000);
      persist();
      if (typeof reply === "function") reply();
    });
    s.on("admin:broadcast", (d) => {
      if (!s.data.ok || !d) return;
      const message = text(d.message, 200).trim();
      if (!message) return;
      const target = d.targetRoom === "all" ? suivi : suivi.to(`room:${text(d.targetRoom, 30)}`);
      target.emit("announce", message);
    });
  });
  // les fiches ne sont envoyées qu'aux sockets authentifiés
  admin.emit = (ev, data) => admin.to("admins").emit(ev, data);
};
