# Première partie sur la télé

Pour jouer avec un téléphone hôte, ouvre [Exploration](https://madec01.github.io/island/exploration/) puis [la page TV](https://madec01.github.io/island/exploration/tv.html) sur le grand écran. Suis [les étapes d’association](ECRAN.md).

## Héberger sur un ordinateur

**Matériel** — Un ordinateur relié à la télé en HDMI, le Wi-Fi de la maison et un navigateur récent sur chaque téléphone. Le navigateur intégré de la télé peut aussi servir s’il prend en charge les standards Web récents.

### Archive prête à jouer

1. Installer [Node.js 24 LTS](https://nodejs.org/) sur l’ordinateur. Aucune installation sur les téléphones. Décompresser **tout** le ZIP Salon.
2. Double-cliquer sur `LANCER_LE_JEU.bat` sous Windows. Sur Mac, lancer `Jouer.command` ou ouvrir le Terminal dans le dossier et saisir `sh Jouer.command`. La version Salon contient déjà les dépendances et le jeu compilé. Elle peut fonctionner sur un réseau local sans connexion Internet.
3. La fenêtre de commande reste ouverte. Le lanceur demande au navigateur d’ouvrir l’écran TV. En cas d’échec, saisir le lien **Écran commun** du terminal dans le navigateur. Si le réseau choisi est incorrect, essayer l’autre adresse affichée.
4. L’hôte scanne le premier QR, crée le salon et touche **Associer à mon salon**. Le QR change et les amis peuvent rejoindre. Passer directement à l’étape 4 des instructions de soirée.

### Avec les sources du projet

1. Installer Node.js 24 LTS depuis [nodejs.org](https://nodejs.org/). Décompresser le dossier complet sur le PC.
2. Dans ce dossier, lancer `npm ci` puis `npm run play`. Le terminal propose des liens **Téléphones** et **Écran commun**. Autoriser les connexions entrantes sur le réseau privé si le système le demande.
3. Vérifier que le navigateur d’un téléphone connecté au même Wi-Fi ouvre le lien Téléphones. Ne pas utiliser le Wi-Fi invité isolé. Si plusieurs adresses apparaissent, privilégier celle du réseau de la maison.

### À chaque soirée

1. Démarrer le serveur avec `npm start` si nécessaire. Laisser le terminal et le PC allumés.
2. Sur le téléphone de l’hôte, ouvrir le lien Téléphones, toucher **Créer une partie**, choisir un pseudo et un animal. Toucher **Ajouter un écran**.
3. Sur l’ordinateur relié à la télé, ouvrir le lien Écran commun. Saisir le **code TV temporaire** du téléphone. Le code est à usage unique et dure deux minutes. Passer en plein écran. Pour garder les secrets de l’hôte, afficher uniquement cet écran public.
4. Les amis scannent le QR ou ouvrent le lien Téléphones, choisissent **Rejoindre** et saisissent le **code du salon**. Le code du salon et le code TV sont différents.
5. Choisir la durée. Pour une première traversée, garder **Classique**. Toucher **Lancer la partie**. Si tout le monde joue sur téléphone, les étapes d’association sont facultatives.
6. Sur le podium, enregistrer la photo puis toucher **Revanche**. La partie repart dans le même salon.

### Les règles en trente secondes

Choisis en secret où chercher de l’or. Seul, tu prends tout. À plusieurs, vous partagez. À deux ou plus sur un sol fissuré, plouf ! Gagne les défis et finis la partie avec le plus d’or. Pense à ta mission secrète, elle vaut huit pièces.

## Google Cast avec un récepteur personnalisé

Le lancement Cast réel demande une configuration Internet distincte. Cette version ne contient aucun identifiant emprunté. Ne jamais utiliser un identifiant de récepteur multimédia par défaut.

### Configuration initiale du propriétaire

1. Héberger la version compilée sur HTTPS et le serveur sur WSS. Vérifier que `receiver.html` répond sans compte, sans page d’interposition ni certificat privé. Sur Pages, l’URL prévue est `https://madec01.github.io/island/receiver.html` uniquement après déploiement. Contrôler aussi les images, les polices et les fichiers audio.
2. Avec le compte autorisé, ouvrir la [console développeur Cast](https://cast.google.com/publish/). L’inscription peut entraîner des frais. Examiner les conditions avant toute validation. Ajouter une application **Custom Receiver**. Renseigner le nom et l’URL HTTPS complète de `receiver.html`, enregistrer puis copier l’**Application ID**.
3. Dans les appareils de test, ajouter le numéro de série **Cast** du Chromecast ou du logiciel Cast d’Android TV. La console peut afficher ce numéro en envoyant sa page vers la télévision. Le numéro matériel de la télévision peut être différent.
4. Suivre le délai de la console. Le guide Google consulté indique 15 minutes. Vérifier le statut de l’appareil, redémarrer le récepteur, puis revérifier sa disponibilité. Un récepteur non publié est limité aux appareils enregistrés. Pour les autres téléviseurs, suivre la publication Google sans présumer du délai.
5. Placer l’identifiant dans `VITE_CAST_APP_ID` et les adresses dans `VITE_PUBLIC_BASE_URL` et `VITE_WS_URL` selon le [README](README.md). Reconstruire avec `npm run build` et redéployer les fichiers. Le canal est `urn:x-cast:com.madec.aladerive`. Le serveur émet un ticket public TV à usage unique valable 45 secondes.
6. Tester sur le même Wi-Fi avec Chrome Android. Créer le salon, toucher **Configurer Cast** puis **Caster sur la télé**, choisir l’appareil et attendre le QR puis la confirmation. Vérifier la déconnexion, le retour en cours de jeu, le podium et la revanche. Consigner le modèle de récepteur, les versions, la date et les résultats. Ces étapes physiques restent à valider.

### Les soirs suivants

Créer un salon dans Chrome Android depuis l’URL HTTPS, activer Cast, toucher de nouveau le bouton et choisir la télévision. Les invités Android ou iPhone scannent le QR. Chrome sur iOS ne lance pas cette session Web Cast. Pour arrêter la diffusion, ouvrir la roue dentée sur le téléphone de l’hôte et toucher **Arrêter Cast**.

## Dépannage

- **Pas de Cast** — Vérifier l’ID dans le build, Chrome Android, le HTTPS, le même réseau et le statut du récepteur. Utiliser l’écran Web associé ou continuer directement sur les téléphones.
- **QR inutilisable** — Saisir le code salon manuellement. Vérifier que l’adresse du jeu est accessible sur l’autre appareil. Si elle pointe sur localhost, ouvrir la TV via son adresse réseau ou corriger la base publique puis reconstruire.
- **Télé coupée** — Continuer sur les mobiles. Depuis la roue dentée de l’hôte, refaire l’association TV ou Cast. Garder le salon existant.
- **Silence** — Vérifier le bouton Son, le volume média et les préférences. Toucher **Activer le son** sur la TV Web ou chez l’hôte. La TV audible a priorité, puis le téléphone de l’hôte.
- **Téléphone verrouillé** — Revenir dans le même onglet. Un robot peut avoir pris les commandes. Patienter pendant la reconnexion, puis reprendre. Si l’hôte quitte, les droits passent à un autre humain.
- **Image saccadée** — Ouvrir `tv.html?lite=1` pour le mode léger et activer le mouvement réduit dans les préférences.

### Documentation Google consultée

[Enregistrement](https://developers.google.com/cast/docs/registration?hl=fr) · [Prérequis](https://developers.google.com/cast/docs/web_sender?hl=fr) · [Émetteur](https://developers.google.com/cast/docs/web_sender/integrate) · [Récepteur](https://developers.google.com/cast/docs/web_receiver/basic?hl=fr) · [CastSession](https://developers.google.com/cast/docs/reference/web_sender/cast.framework.CastSession) · [CastReceiverContext](https://developers.google.com/cast/docs/reference/web_receiver/cast.framework.CastReceiverContext) · [CastReceiverOptions](https://developers.google.com/cast/docs/reference/web_receiver/cast.framework.CastReceiverOptions)
