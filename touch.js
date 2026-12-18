// Joystick virtuel pour mobile et tablette (déplacement), + double-tap pour avancer.
// Fonctionne avec le rig existant : follow-camera applique ensuite les collisions.
(function () {
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  if (!isTouch) return;

  const SPEED = 2.2;      // m/s, comme le stick VR
  const DOUBLE_MS = 300;  // délai max entre deux taps
  const WALK_MS = 1200;   // durée de marche après un double-tap

  const css = document.createElement("style");
  css.textContent = `
    #joy { position: fixed; left: 24px; bottom: 90px; width: 130px; height: 130px; z-index: 12;
      border-radius: 50%; background: rgba(20,24,32,.35); border: 2px solid rgba(255,255,255,.45);
      touch-action: none; -webkit-user-select: none; user-select: none; }
    #joy i { position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px 0 0 -28px;
      border-radius: 50%; background: rgba(255,255,255,.75); box-shadow: 0 2px 8px rgba(0,0,0,.35); pointer-events: none; }
    body.in-vr #joy { display: none; }`;
  document.head.appendChild(css);

  const joy = document.createElement("div");
  joy.id = "joy";
  joy.innerHTML = "<i></i>";
  document.body.appendChild(joy);
  const knob = joy.firstChild;

  let axis = [0, 0], touchId = null, walkUntil = 0;
  const R = 50; // rayon de débattement (px)

  function setAxis(t) {
    const b = joy.getBoundingClientRect();
    let dx = t.clientX - (b.left + b.width / 2), dy = t.clientY - (b.top + b.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    axis = [dx / R, dy / R]; // x : droite, y : bas = reculer
  }
  function release() {
    touchId = null; axis = [0, 0];
    knob.style.transform = "";
  }
  const find = (e) => [...e.changedTouches].find((t) => t.identifier === touchId);

  joy.addEventListener("touchstart", (e) => {
    e.preventDefault(); e.stopPropagation();
    if (touchId !== null) return;
    touchId = e.changedTouches[0].identifier;
    setAxis(e.changedTouches[0]);
  }, { passive: false });
  joy.addEventListener("touchmove", (e) => {
    e.preventDefault(); e.stopPropagation();
    const t = find(e); if (t) setAxis(t);
  }, { passive: false });
  ["touchend", "touchcancel"].forEach((n) =>
    joy.addEventListener(n, (e) => { e.preventDefault(); e.stopPropagation(); if (find(e)) release(); }, { passive: false }));

  // Double-tap sur la scène (hors boutons et menus) : avance quelques instants
  let lastTap = 0, tapStart = null;
  document.addEventListener("touchstart", (e) => {
    if (e.target.closest("#joy, #menu, #menu-toggle, #help-btn, #help-form, #login, .help-reply")) return;
    if (e.touches.length === 1) tapStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!tapStart || e.target.closest("#joy, #menu, #menu-toggle, #help-btn, #help-form, #login, .help-reply")) return;
    const t = e.changedTouches[0];
    const moved = Math.hypot(t.clientX - tapStart.x, t.clientY - tapStart.y) > 12; // glissé = rotation de la vue
    tapStart = null;
    if (moved) return;
    const now = Date.now();
    if (now - lastTap < DOUBLE_MS) { walkUntil = now + WALK_MS; lastTap = 0; } else lastTap = now;
  }, { passive: true });

  // Masque le joystick en casque
  const hook = setInterval(() => {
    const scene = document.querySelector("a-scene");
    if (!scene) return;
    clearInterval(hook);
    scene.addEventListener("enter-vr", () => document.body.classList.add("in-vr"));
    scene.addEventListener("exit-vr", () => document.body.classList.remove("in-vr"));
  }, 500);

  // Boucle de déplacement : même formule que le stick gauche en VR
  let prev = performance.now();
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    let [x, y] = axis;
    if (Math.hypot(x, y) < 0.15) { x = 0; y = 0; }
    if (!x && !y && Date.now() < walkUntil) y = -1; // double-tap : tout droit
    if (!x && !y) return;
    const camEl = document.getElementById("player"), rig = document.getElementById("rig");
    const scene = document.querySelector("a-scene");
    if (!camEl || !rig || !scene || !scene.hasLoaded || scene.is("vr-mode")) return;
    if (document.querySelector("#hud > *")) return; // un panneau est ouvert : on ne bouge pas
    const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, "YXZ");
    camEl.object3D.getWorldQuaternion(q);
    const yaw = e.setFromQuaternion(q).y, s = SPEED * dt;
    rig.object3D.position.x += (x * Math.cos(yaw) + y * Math.sin(yaw)) * s;
    rig.object3D.position.z += (-x * Math.sin(yaw) + y * Math.cos(yaw)) * s;
  })(prev);
})();
