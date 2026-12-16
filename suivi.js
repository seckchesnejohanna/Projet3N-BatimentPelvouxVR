// Envoie l'avancement au tableau de bord et affiche les annonces de l'admin.
(function () {
  const params = new URLSearchParams(location.search);
  // app.js (chargé juste avant) publie la semaine et la clé de progression du jour affiché
  const info = window.VR_DAY || {};
  const day = info.week || (params.get("day") || "1").replace(/\D/g, "") || "1";
  const SKEY = info.skey || (day === "1" ? "vr-proto-state" : `vr-proto-state-s${day}`); // mêmes clés que app.js
  const QKEY = info.qkey || `vr-qcm-${day}`;
  const read = (store, k, d) => { try { return JSON.parse(store.getItem(k)) || d; } catch (e) { return d; } };

  const uid = localStorage.getItem("vr-num");

  const socket = io("/suivi");
  const qcm = read(sessionStorage, QKEY, { score: "", at: 0 });
  let lastResult = null;

  function send() {
    const scene = document.querySelector("a-scene");
    if (!scene) return;
    // le score du QCM est lu sur le panneau de résultat affiché par app.js
    let result = null;
    document.querySelectorAll("#hud [utext]").forEach((e) => {
      const t = e.components && e.components.utext && e.components.utext.text;
      const m = t && t.match(/^Score : (\d+) \/ (\d+)/);
      if (m) result = { el: e, score: `${m[1]}/${m[2]}` };
    });
    if (result && result.el !== lastResult) {
      lastResult = result.el;
      qcm.score = result.score; qcm.at = Date.now();
      sessionStorage.setItem(QKEY, JSON.stringify(qcm));
    }
    socket.emit("player:update", {
      uid, day,
      name: localStorage.getItem("vr-name"),
      room: scene.dataset.room,
      state: read(localStorage, SKEY, {}),
      qcmScore: qcm.score, qcmAt: qcm.at,
    });
  }
  setInterval(send, 2000);

  // ---- Demande d'aide ----
  const CATS = ["QCM", "Porte ou code", "Vidéo", "Son ou micro", "Autre"];
  const make = (tag, parent, props = {}) => parent.appendChild(Object.assign(document.createElement(tag), props));
  const ask = (category, message, then) => {
    send(); // la fiche doit exister côté serveur
    socket.emit("help:new", { category, message }, (r) => then(r.info));
  };

  // Ordinateur / mobile : bouton en bas à gauche
  const btn = make("button", document.body, { id: "help-btn", type: "button", textContent: "Aide" });
  const form = make("form", document.body, { id: "help-form", hidden: true });
  form.innerHTML = `<b>Demander de l'aide</b>
    <select>${CATS.map((c) => `<option>${c}</option>`).join("")}</select>
    <textarea maxlength="300" rows="3" placeholder="Message (facultatif)"></textarea>
    <button>Envoyer</button><p role="status"></p>`;
  const status = form.querySelector("p");
  btn.onclick = () => { form.hidden = !form.hidden; status.textContent = ""; };
  form.onsubmit = (e) => {
    e.preventDefault();
    const area = form.querySelector("textarea");
    ask(form.querySelector("select").value, area.value, (info) => { status.textContent = info; area.value = ""; });
  };

  // Casque : bouton sur la main gauche, panneau devant les yeux (visé au laser droit)
  let panel = null;
  const entity = (tag, parent, attrs) => {
    const e = document.createElement(tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return parent.appendChild(e);
  };
  const rays = (sel) => ["a-scene", "#laser"].forEach((q) => document.querySelector(q).setAttribute("raycaster", "objects", sel));
  const closePanel = () => { if (panel) { panel.remove(); panel = null; rays(".clickable"); } };
  const button3d = (parent, label, y, width, fn) => {
    const b = entity("a-plane", parent, { class: "clickable helpbtn", width, height: 0.14, position: `0 ${y} 0.01`, material: "color: #34445a; shader: flat" });
    entity("a-entity", b, { position: "0 0 0.01", utext: { value: label, width, size: 0.07 } });
    b.addEventListener("click", (e) => { e.stopPropagation(); setTimeout(fn); });
  };
  function openPanel(title, buttons) {
    closePanel();
    panel = entity("a-entity", document.getElementById("player"), { position: "0 0 -1.4" });
    entity("a-plane", panel, { width: 1.6, height: 1.5, material: "color: #12161d; shader: flat" });
    entity("a-entity", panel, { position: "0 0.55 0.01", utext: { value: title, width: 1.5, size: 0.07, color: "#99ccff" } });
    buttons.forEach(([label, fn], i) => button3d(panel, label, 0.25 - i * 0.17, 1.2, fn));
    setTimeout(() => rays(".helpbtn"), 50);
  }
  const helpPanel = () => openPanel("Demander de l'aide", [
    ...CATS.map((c) => [c, () => ask(c, "", (info) => openPanel(info, [["Fermer", closePanel]]))]),
    ["Fermer", closePanel],
  ]);
  const handTimer = setInterval(() => {
    const scene = document.querySelector("a-scene");
    const hand = scene && scene.querySelector("[hand-controls]");
    if (!hand || !scene.hasLoaded) return;
    clearInterval(handTimer);
    const holder = entity("a-entity", hand, { position: "0 0.08 -0.05", rotation: "-45 0 0", visible: false });
    const show = (on) => {
      holder.setAttribute("visible", on);
      if (on && !holder.firstChild) button3d(holder, "Aide", 0, 0.2, helpPanel);
      if (!on) { holder.innerHTML = ""; closePanel(); }
    };
    scene.addEventListener("enter-vr", () => show(true));
    scene.addEventListener("exit-vr", () => show(false));
  }, 500);

  // Réponse du professeur (reste affichée jusqu'à « OK »)
  socket.on("help:reply", (reply, received) => {
    received();
    const box = make("div", document.body, { className: "help-reply" });
    make("p", box, { textContent: `Réponse du professeur : ${reply}` });
    make("button", box, { type: "button", textContent: "OK", onclick: () => box.remove() });
    const scene = document.querySelector("a-scene");
    if (scene && scene.is("vr-mode"))
      openPanel("Réponse du professeur", [[reply.slice(0, 40), () => {}], ["OK", () => { closePanel(); box.remove(); }]]);
    if (scene && scene.is("vr-mode") && reply.length > 40)
      panel.children[2].querySelector("[utext]").setAttribute("utext", { value: reply, size: 0.045 });
  });

  let timer;
  socket.on("announce", (message) => {
    // bandeau à l'écran
    let div = document.getElementById("announce");
    if (!div) { div = document.createElement("div"); div.id = "announce"; document.body.appendChild(div); }
    div.textContent = `📢 ${message}`;
    // en casque seulement (le bandeau HTML n'y est pas visible)
    const cam = document.getElementById("player");
    let t = document.getElementById("announce-vr");
    const inVR = cam && cam.sceneEl.is("vr-mode");
    if (inVR && !t) { t = document.createElement("a-entity"); t.id = "announce-vr"; t.setAttribute("position", "0 0.55 -1.6"); cam.appendChild(t); }
    if (t) t.setAttribute("utext", { value: `Annonce : ${message}`, width: 2, size: 0.08, color: "#ffd54a", order: 110 });
    clearTimeout(timer);
    timer = setTimeout(() => { div.remove(); if (t) t.remove(); }, 12000);
  });
})();
