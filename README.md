# OnTime — Vite + React

## Lancer en local
```bash
npm install
npm run dev          # http://localhost:5173
```
Compte par défaut : **admin / admin123** (créez ensuite professeurs, étudiants et séances).

## Scanner QR (caméra)
- Espace Étudiant > « Scanner le QR Code du professeur » ouvre la caméra (html5-qrcode).
- Le QR du professeur est un vrai QR Code (`ONTIME|<id séance>|<créneau 15 s>`), renouvelé toutes les 15 s.
- Si aucune caméra n'est détectée (ou accès refusé), un bouton « Simuler le scan » apparaît en secours.
- La caméra exige `localhost` ou HTTPS. Depuis un téléphone sur le réseau local : `npm run dev:https`
  puis ouvrez `https://<IP-du-PC>:5173` (acceptez le certificat auto-signé).

## Données
Les données (utilisateurs, séances, pointages, justificatifs, récompenses) sont enregistrées dans le
`localStorage` du navigateur et synchronisées entre onglets du même navigateur.
Il n'y a pas de serveur : deux appareils différents ne partagent pas leurs données.
Pour un usage multi-appareils, il faut ajouter un backend (API + base de données).

## Structure
```
ontime-app/
├── index.html
├── package.json
├── vite.config.js · postcss.config.js · tailwind.config.js
└── src/
    ├── main.jsx        point d'entrée
    ├── App.jsx         application (3 espaces, justificatifs, récompenses…)
    ├── QrScanner.jsx   scanner caméra (html5-qrcode)
    └── index.css       Tailwind + thème sombre
```
