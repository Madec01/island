# Ajouter un écran à la partie

## Configuration initiale

Relie le PC à la télévision en HDMI. En local, installe [Node.js 24 LTS](https://nodejs.org/) sur le PC et décompresse entièrement le ZIP Salon. Réunis les appareils sur le même réseau privé. Autorise Node sur ce réseau si le système le demande. Garde le pare-feu actif.

Pour utiliser un service déjà déployé, ouvre simplement son adresse suivie de `tv.html` sur le PC. Les mobiles doivent utiliser ce même service. Le déploiement public de cette version reste en attente.

## Chaque soirée

1. En local, double-clique sur **LANCER_LE_JEU.bat** sous Windows, ou lance `sh Jouer.command` sous macOS. Laisse le terminal ouvert. Le lien **Écran commun** permet de rouvrir le plateau. Passe en plein écran avec F11 sur PC.
2. L’hôte scanne le **premier QR** depuis son téléphone. Crée un salon puis confirme **Associer à mon salon**, ou sélectionne ton salon déjà ouvert dans ce navigateur. Ce QR se renouvelle toutes les deux minutes.
3. Les amis scannent le **nouveau QR** pour rejoindre le salon. L’hôte lance la partie sur son téléphone. La télévision ne prend aucune place.
4. Pendant les défis, chacun peut choisir **Passer en manette** ou **Jouer sur mon téléphone**. Pour arrêter la diffusion, l’hôte touche **Retirer l’écran** dans le salon ou les préférences ⚙.

## Dépannage

- **QR illisible ou salon introuvable** — Depuis le téléphone de l’hôte, touche **Ajouter un écran** dans le salon ou ⚙. Saisis le code TV sur le PC. Les invités utilisent le code du salon, différent. En local, vérifie que les deux adresses du terminal correspondent au même Wi-Fi privé.
- **Écran coupé** — Continue sur les téléphones. Si seul le câble a été retiré, le PC peut rester connecté. Choisis la vue téléphone ou retire l’écran. Reconnecte le plateau avec un nouveau code. Garde le serveur allumé.
- **Silence** — Touche ⚙ puis **Activer le son** sur la page PC ou sur le téléphone hôte. Une seule source de musique est active.
- **Cast absent** — L’écran Web en HDMI fonctionne directement. Cast nécessite Internet, HTTPS et un récepteur Google enregistré. Voir [la configuration Cast](TELE.md). Aucun test Cast physique n’a été réalisé.
