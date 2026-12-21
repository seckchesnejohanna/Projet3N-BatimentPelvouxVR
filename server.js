// Serveur : fichiers statiques + signalisation Networked-A-Frame (EasyRTC)
// + API de présence par salle (/api/rooms) + supervision admin.
const http = require("http");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const { Server } = require("socket.io");
const easyrtc = require("open-easyrtc");
const attachSupervision = require("./supervision");
const config = require("./rooms.json");
const qr = require("./qr-codes.json");

const PORT = process.env.PORT || 8080;
// Mot de passe admin : variable d'environnement ADMIN_KEY, sinon tiré au hasard à chaque démarrage
const ADMIN_KEY = process.env.ADMIN_KEY || crypto.randomBytes(4).toString("hex");
const app = express();
const webServer = http.createServer(app);

// ---- Présence : salle -> ensemble d'identifiants easyrtc ----
const presence = new Map(config.rooms.map((r) => [r.id, new Set()]));

easyrtc.events.on("roomJoin", (connectionObj, roomName, roomParameter, callback) => {
  const set = presence.get(roomName);
  console.log(`[join] ${roomName} <- ${connectionObj.getEasyrtcid()}`);
  if (set) set.add(connectionObj.getEasyrtcid());
  easyrtc.events.defaultListeners.roomJoin(connectionObj, roomName, roomParameter, callback);
});

easyrtc.events.on("roomLeave", (connectionObj, roomName, callback) => {
  const set = presence.get(roomName);
  console.log(`[leave] ${roomName} <- ${connectionObj.getEasyrtcid()}`);
  if (set) set.delete(connectionObj.getEasyrtcid());
  easyrtc.events.defaultListeners.roomLeave(connectionObj, roomName, callback);
});

// ---- Routes ----
const sendFile = (file) => (req, res) => res.sendFile(path.join(__dirname, file));
app.get("/", sendFile("index.html"));
for (const f of ["admin.html", "login.js", "avatar.js", "suivi.js", "app.js", "hall-a.js", "hall-b.js", "hall-b-etage.js", "qr.html", "qcm.json"])
  app.get(`/${f}`, sendFile(f));
// scenario.json (semaine 1, mercredi), scenario-s2.json (semaine 2)...
// et scenario-s1-lundi.json, scenario-s1-mardi.json... (jours de la semaine 1)
// tutorial-s1.json : tutoriel d'entrée de la semaine 1
app.get(/^\/(scenario(-s\d+(-[a-z]+)?)?|tutorial-s\d+)\.json$/, (req, res) => res.sendFile(path.join(__dirname, req.path.slice(1))));
app.use("/assets", express.static(path.join(__dirname, "assets")));

// ---- QR codes : le jeton est le secret, il n'apparaît dans aucun fichier servi au client ----
const qrLookup = (token) => (Object.prototype.hasOwnProperty.call(qr.tokens, token) ? qr.tokens[token] : null);
// URL encodée dans le QR code : /qr/<jeton> -> redirige vers la bonne salle, avec le jeton à valider
app.get("/qr/:token", (req, res) => {
  const t = qrLookup(req.params.token);
  if (!t) return res.status(404).send("QR code inconnu.");
  console.log(`[qr] scan : ${t.label}`);
  res.redirect(`/?day=${t.day}&room=${t.room}&qr=${encodeURIComponent(req.params.token)}`);
});
// Le client vérifie le jeton ici : réponse = ce que le scan débloque
app.get("/api/qr/:token", (req, res) => {
  const t = qrLookup(req.params.token);
  if (!t) return res.status(404).json({ ok: false });
  res.json({ ok: true, day: t.day, unlock: t.unlock });
});

app.get("/api/rooms", (req, res) => {
  res.json({
    default: config.default,
    rooms: config.rooms.map((r) => ({ ...r, count: presence.get(r.id).size })),
  });
});

// ---- Socket.io + EasyRTC ----
const io = new Server(webServer, { cors: { origin: "*" } });
io.on("connection", (s) => console.log(`[socket] client connecté ${s.id}`));
attachSupervision(io, ADMIN_KEY);
easyrtc.setOption("logLevel", "warning");
easyrtc.setOption("demosEnable", false);

easyrtc.listen(app, io, null, (err) => {
  if (err) throw err;
  webServer.listen(PORT, () => {
    console.log(`Bâtiment VR sur http://localhost:${PORT}`);
    console.log(`[admin] mot de passe : ${process.env.ADMIN_KEY ? "(celui de ADMIN_KEY)" : ADMIN_KEY}`);
    for (const [token, t] of Object.entries(qr.tokens))
      console.log(`[qr] ${t.label} -> à encoder dans le QR code : <adresse publique>/qr/${token}`);
  });
});
