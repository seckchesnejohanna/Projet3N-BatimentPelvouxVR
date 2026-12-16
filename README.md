# Bâtiment VR - starter A-Frame + Networked-A-Frame

Un hall et 3 salles (20-40 personnes chacune), avatars avec pseudo, voix spatiale,
compteur de présence par salle, portes et menu de navigation (casque, ordinateur, mobile).

## Lancer

```bash
npm install
npm start
# ouvrir http://localhost:8080
# le mot de passe pur accéder à la supervision admin : [admin] mot de passe : 
```

Ouvrez plusieurs onglets pour simuler plusieurs visiteurs. Le micro n'est accessible
qu'en HTTPS (ou sur `localhost`). Pour tester avec un Quest, exposez le serveur en HTTPS
(par exemple avec `ngrok http 8080` ou un reverse proxy Caddy/Nginx).

## Fichiers

| Fichier | Rôle |
|---|---|
| `rooms.json` | Définition du bâtiment : salles, capacités, tailles, couleurs, portes |
| `server.js` | Express + Socket.io + EasyRTC, et API `/api/rooms` (présence en direct) |
| `index.html` | Page et styles du menu |
| `app.js` | Construit la salle demandée, avatars, voix, portes, menu |
| `scenario-s2.json` | Journée semaine 2 : QR code, PNJ L3 dans le hall A, bureaux des professeurs |
| `scenario-s1-mardi.json` | Jour 2 semaine 1 : Cours 0, PNJ secretariat, vidéo tutoriel hyperplanning, PNJ expliquant la numérotation des salles |
| `scenario-s1-lundi.json` | Jour 1 semaine 1 : Tutoriel + Exploration du batiment (3min), écran d'information |
| `tutoriel-s1.json` | Tutoriel avec le jour 1 : Déplacement, Camera, clic d'objets, panneaux et PNJ, visionnage de vidéo, QCM basique |
| `qr-codes.json` | Jetons des QR codes (secrets, jamais servis au client) et ce qu'ils débloquent |
| `qr.html` | Petit générateur de QR code à imprimer |
| `hall-a.js` | Rez-de-chaussée du Hall A d'après le plan : murs, portes, arbres, escaliers, collisions |
| `hall-b.js` | Hall B d'après la carte « map hall b » (même échelle que le hall A) : murs, portes, salles, 3 arbres, escaliers, décor, collisions |

## Fonctionnement

- Chaque salle est une instance NAF indépendante (`?room=salle-a`). Le visiteur n'est
  connecté qu'à une salle à la fois, donc la charge est celle de 20-40 personnes.
- Franchir une porte (clic souris ou gâchette du contrôleur droit) ou utiliser le menu
  recharge la page sur la nouvelle salle, avec un fondu.
- Le serveur compte les visiteurs par salle. Les portes affichent `n/capacité` et la
  navigation refuse l'entrée si la salle est pleine.
- La voix est spatiale : elle s'estompe linéairement jusqu'à 15 m.
- En VR : stick gauche pour se déplacer, gâchette droite pour cliquer sur une porte.

## Limites connues et prochaines étapes

1. **Maillage WebRTC** : l'adaptateur EasyRTC relie chaque participant à tous les autres
   de la salle. C'est correct jusqu'à environ 20-25 personnes. Pour 30-40, passez à un
   adaptateur WebSocket pour les données et à un SFU (LiveKit, Janus) pour la voix.
2. **Capacité** : elle est vérifiée côté client avant d'entrer. Pour la rendre stricte,
   refusez la connexion dans le listener `roomJoin` de `server.js`.
3. **Rendu Quest** : avatars volontairement légers (quelques sphères). Remplacez-les par
   des glTF de moins de 3000 triangles et limitez le nombre d'avatars affichés.
4. **À ajouter** : mode présentateur et scène, partage d'écran, chat texte, émotes,
   rôles et modération (muet, exclusion), message global de l'organisateur,
   téléportation, mains des avatars.
5. Les versions des paquets (`open-easyrtc`, `networked-aframe`) sont à vérifier lors
   du premier `npm install`.

## Semaine 1 : Batiment seulement virtuel

**Lundi** (`week=1&day=lundi` (Salle tutoriel)) 
- Lancement du tutoriel avec 6 étapes dans une salle simple : Pour les déplacements, la camera, le clic d'objets, de panneaux et de PNJ (dialogues), un visionnage de vidéo pour la demande d'aide.
- Un QCM obligatoire est lancé au clic de la porte pour sortir (3 questions)
- Téléportation dans le hall d'entrée du hall B : Phase d'exploration du batiment d'une duration de 3 minutes, toutes les salles cliquables sont fermées
- A la fin de ce timer, une annonce est donnée : l'écran d'information vient de s'allumer
- Fin de session : Clic sur l'écran d'information -> Information sur le cours 0 pour la prochaine session et cloture des missions du jour


**Mardi**
- Lien du mail aux étudiants : `week=1&day=mardi` (Hall B).
- Avant le scan : la porte « Bureaux des professeurs » (nord-ouest du Hall A) est verrouillée
  (`gate: qrOk`), AX12 et la salle informatique sont fermées (`lockedRooms`).
- QR code imprimé = `<adresse publique>/qr/combe-s2-k7q3x9` (jeton dans `qr-codes.json`,
  affiché au démarrage de `npm start`). Le serveur redirige vers le Hall A et valide le jeton.
- Après le scan : la porte se débloque et le PNJ L3 apparaît dans le Hall A. Il envoie les
  étudiants voir M. Combe : 4 portes d'enseignants, une seule est la bonne.
- Test sans imprimer : bouton « Simuler le scan du QR code » dans le menu, ou ouvrir
  `/qr/combe-s2-k7q3x9` directement.
- Limite : la progression reste locale au navigateur (comme en semaine 1) ; le jeton est
  vérifié côté serveur mais le déblocage est mémorisé côté client.

**Mercredi**
- Lien du mail aux étudiants : `week=1&day=mercredi` (Hall B).


## Semaine 2 : Batiement virtuel et lien au réel avec QR code (`?day=2`)

- Lien du mail aux étudiants : `/?day=2` (Hall A). Progression séparée de la semaine 1.
- Avant le scan : la porte « Bureaux des professeurs » (nord-ouest du Hall A) est verrouillée
  (`gate: qrOk`), AX12 et la salle informatique sont fermées (`lockedRooms`).
- QR code imprimé = `<adresse publique>/qr/combe-s2-k7q3x9` (jeton dans `qr-codes.json`,
  affiché au démarrage de `npm start`). Le serveur redirige vers le Hall A et valide le jeton.
- Après le scan : la porte se débloque et le PNJ L3 apparaît dans le Hall A. Il envoie les
  étudiants voir M. Combe : 4 portes d'enseignants, une seule est la bonne.
- Test sans imprimer : bouton « Simuler le scan du QR code » dans le menu, ou ouvrir
  `/qr/combe-s2-k7q3x9` directement.
- Limite : la progression reste locale au navigateur (comme en semaine 1) ; le jeton est
  vérifié côté serveur mais le déblocage est mémorisé côté client.
