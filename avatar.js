// Personnalisation de l'avatar (tenue, chapeau, lunettes), visible par les autres joueurs.
// Chargé avant app.js : complète le schéma réseau sans modifier app.js.
(function () {
  const part = (parent, tag, attrs) => {
    const e = document.createElement(tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
  };
  const mat = (c) => `color: ${c}; shader: flat`;

  AFRAME.registerComponent("avatar-look", {
    schema: { hat: { default: "aucun" }, glasses: { default: false }, body: { default: "#333333" } },
    update() { this.draw(); },
    draw() {
      if (this.el.id === "me") return; // on ne dessine pas son propre avatar
      const cone = this.el.querySelector("a-cone");
      if (!cone) { this.retry = setTimeout(() => this.draw(), 100); return; }
      cone.setAttribute("material", "color", this.data.body);
      if (this.group) this.group.remove();
      const g = (this.group = document.createElement("a-entity"));
      const { hat, glasses } = this.data;
      if (hat === "diplome") {
        part(g, "a-cylinder", { position: "0 0.2 0", radius: 0.12, height: 0.08, material: mat("#111111") });
        part(g, "a-box", { position: "0 0.25 0", rotation: "0 45 0", width: 0.3, height: 0.02, depth: 0.3, material: mat("#111111") });
        part(g, "a-box", { position: "0.19 0.18 0", width: 0.015, height: 0.14, depth: 0.015, material: mat("#f2c14e") });
      } else if (hat === "casquette") {
        part(g, "a-sphere", { position: "0 0.13 0", radius: 0.17, "theta-length": 90, material: mat("#c0392b") });
        part(g, "a-box", { position: "0 0.14 -0.2", width: 0.2, height: 0.02, depth: 0.14, material: mat("#c0392b") });
      } else if (hat === "bonnet") {
        part(g, "a-sphere", { position: "0 0.11 0", radius: 0.19, "theta-length": 90, material: mat("#2f5d8a") });
        part(g, "a-sphere", { position: "0 0.31 0", radius: 0.04, material: mat("#ffffff") });
      }
      if (glasses) {
        for (const x of [-0.07, 0.07])
          part(g, "a-torus", { position: `${x} 0.04 -0.21`, radius: 0.045, "radius-tubular": 0.007, material: mat("#111111") });
        part(g, "a-box", { position: "0 0.04 -0.21", width: 0.05, height: 0.008, depth: 0.008, material: mat("#111111") });
      }
      this.el.appendChild(g);
    },
    remove() { clearTimeout(this.retry); },
  });

  const add = NAF.schemas.add.bind(NAF.schemas);
  NAF.schemas.add = (schema) => {
    if (schema.template === "#avatar-template") {
      schema.components.push("avatar-look");
      let look = {};
      try { look = JSON.parse(localStorage.getItem("vr-look") || "{}"); } catch (e) {}
      add(schema);
      document.getElementById("me").setAttribute("avatar-look", look);
    } else add(schema);
  };
})();
