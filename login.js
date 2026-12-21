// Menu de connexion (étudiant ou admin), puis chargement du bâtiment.
(function () {
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const loadGame = () =>
    ["/hall-a.js", "/hall-b.js", "/hall-b-etage.js", "/avatar.js", "/app.js", "/suivi.js"].forEach((src) => {
      const s = document.createElement("script");
      s.src = src; s.async = false; // exécution dans l'ordre
      document.body.appendChild(s);
    });

  // « Changer de pseudo » (menu en jeu) rouvre ce menu
  document.addEventListener("click", (e) => {
    if (e.target.id !== "rename") return;
    e.preventDefault(); e.stopPropagation();
    sessionStorage.removeItem("vr-logged");
    location.reload();
  }, true);

  // Déjà connecté dans cet onglet (changement de salle) : pas de menu
  if (sessionStorage.getItem("vr-logged") && get("vr-num")) return loadGame();

  const SKINS = ["#f2c9a0", "#d9a06f", "#a86b43", "#6f4228", "#5985ff", "#2fb380"];
  const BODIES = ["#1f33a8", "#f26a1b", "#2e7d4f", "#7b3fb5", "#c0392b", "#333333"];
  const HATS = { aucun: "Aucun", diplome: "Toque", casquette: "Casquette", bonnet: "Bonnet" };
  let look = { hat: "diplome", glasses: false, body: BODIES[0] };
  try { Object.assign(look, JSON.parse(get("vr-look") || "{}")); } catch (e) {}
  let skin = get("vr-color") || SKINS[0];

  const box = document.createElement("div");
  box.id = "login";
  box.innerHTML = `
    <div class="card">
      <img src="/assets/logo-3n.png" alt="Logo 3N" />
      <h1>Prologue ST – Quête 3N</h1>
      <div class="tabs"><button type="button" data-tab="student" class="on">Étudiant</button><button type="button" data-tab="admin">Admin</button></div>
      <form id="f-student">
        <label for="l-num">Numéro étudiant (visible par les professeurs seulement)</label>
        <input id="l-num" required pattern="[A-Za-z0-9]{4,20}" title="4 à 20 chiffres ou lettres" />
        <label for="l-name">Votre pseudo</label>
        <input id="l-name" maxlength="20" required autocomplete="nickname" />
        <div class="avatar">
          <div id="l-preview"></div>
          <div>
            <label>Couleur du visage</label><div class="swatches" id="l-skin"></div>
            <label>Couleur de la tenue</label><div class="swatches" id="l-body"></div>
            <label for="l-hat">Chapeau</label>
            <select id="l-hat">${Object.entries(HATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
            <label class="check"><input type="checkbox" id="l-glasses" /> Lunettes</label>
          </div>
        </div>
        <button class="go">Entrer dans le bâtiment</button>
      </form>
      <form id="f-admin" hidden>
        <label for="l-key">Mot de passe administrateur</label>
        <input id="l-key" type="password" required autocomplete="current-password" />
        <p id="l-error" role="alert"></p>
        <button class="go">Ouvrir le tableau de bord</button>
      </form>
    </div>`;
  document.body.appendChild(box);
  const $ = (id) => box.querySelector("#" + id);

  function preview() {
    const hats = {
      diplome: '<path d="M60 12 100 27 60 42 20 27Z" fill="#111"/><rect x="44" y="33" width="32" height="12" fill="#111"/><path d="M94 29v22" stroke="#f2c14e" stroke-width="3"/>',
      casquette: '<path d="M36 44a24 22 0 0 1 48 0Z" fill="#c0392b"/><rect x="62" y="40" width="34" height="6" rx="3" fill="#c0392b"/>',
      bonnet: '<path d="M35 46a25 28 0 0 1 50 0Z" fill="#2f5d8a"/><circle cx="60" cy="17" r="7" fill="#fff"/>',
    };
    $("l-preview").innerHTML = `<svg viewBox="0 0 120 150" width="120" height="150" role="img" aria-label="Aperçu de l'avatar">
      <path d="M44 88h32l14 60H30Z" fill="${look.body}"/><circle cx="60" cy="62" r="27" fill="${skin}"/>
      <circle cx="50" cy="58" r="5" fill="#fff"/><circle cx="70" cy="58" r="5" fill="#fff"/><circle cx="50" cy="59" r="2.5"/><circle cx="70" cy="59" r="2.5"/>
      ${look.glasses ? '<g fill="none" stroke="#111" stroke-width="2.5"><circle cx="50" cy="58" r="9"/><circle cx="70" cy="58" r="9"/></g>' : ""}
      ${hats[look.hat] || ""}</svg>`;
  }
  const swatches = (id, list, current, pick) => {
    list.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.style.background = c; b.title = c;
      b.className = c === current ? "on" : "";
      b.onclick = () => {
        $(id).querySelectorAll("button").forEach((x) => (x.className = ""));
        b.className = "on"; pick(c); preview();
      };
      $(id).appendChild(b);
    });
  };
  swatches("l-skin", SKINS, skin, (c) => (skin = c));
  swatches("l-body", BODIES, look.body, (c) => (look.body = c));
  $("l-name").value = get("vr-name") || "";
  $("l-num").value = get("vr-num") || "";
  $("l-hat").value = look.hat;
  $("l-glasses").checked = look.glasses;
  $("l-hat").onchange = (e) => { look.hat = e.target.value; preview(); };
  $("l-glasses").onchange = (e) => { look.glasses = e.target.checked; preview(); };
  preview();

  box.querySelectorAll(".tabs button").forEach((b) => {
    b.onclick = () => {
      box.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
      $("f-student").hidden = b.dataset.tab !== "student";
      $("f-admin").hidden = b.dataset.tab !== "admin";
    };
  });

  $("f-student").onsubmit = (e) => {
    e.preventDefault();
    const name = $("l-name").value.replace(/[";:<>&]/g, "").trim().slice(0, 20);
    if (!name) return $("l-name").focus();
    const num = $("l-num").value.toUpperCase();
    if (get("vr-num") && get("vr-num") !== num) { // autre étudiant sur le même appareil : progression remise à zéro
      Object.keys(localStorage).filter((k) => k.startsWith("vr-proto-state")).forEach((k) => localStorage.removeItem(k));
      Object.keys(sessionStorage).filter((k) => k.startsWith("vr-qcm-")).forEach((k) => sessionStorage.removeItem(k));
    }
    localStorage.setItem("vr-num", num);
    localStorage.setItem("vr-name", name);
    localStorage.setItem("vr-color", skin);
    localStorage.setItem("vr-look", JSON.stringify(look));
    sessionStorage.setItem("vr-logged", "1");
    box.remove();
    loadGame();
  };

  $("f-admin").onsubmit = (e) => {
    e.preventDefault();
    const key = $("l-key").value;
    $("l-error").textContent = "Vérification…";
    const s = io("/admin", { forceNew: true });
    const fail = (m) => { $("l-error").textContent = m; s.close(); };
    const timer = setTimeout(() => fail("Le serveur ne répond pas."), 5000);
    s.emit("admin:auth", key, (r) => {
      clearTimeout(timer);
      if (!r.ok) return fail("Mot de passe incorrect.");
      sessionStorage.setItem("vr-admin-key", key);
      location.href = "/admin.html";
    });
  };
})();