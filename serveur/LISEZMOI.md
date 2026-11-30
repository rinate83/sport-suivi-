# Serveur ApexFit (gratuit, Cloudflare Workers)

Facultatif. Il ajoute à ApexFit :
- **les classements** : groupes d'amis (code d'invitation) et classement général facultatif, avec un pseudo et des chiffres d'entraînement uniquement ;
- **le mode coach** : le client partage ce qu'il choisit, chiffré avec la clé du code d'invitation (le serveur ne peut pas le lire) ;
- **les notifications** : rappels de séance et pesée du mois, même appli fermée ;
- **la sauvegarde en ligne chiffrée** : les données sont chiffrées sur le téléphone avec un code secret, et le serveur ne peut pas les lire.

Tout tient dans l'offre gratuite de Cloudflare (100 000 requêtes par jour). Aucune clé à créer : le serveur fabrique lui-même ses clés de notification.

## Installation la plus simple : dépôt GitHub relié à Cloudflare

Le fichier `wrangler.jsonc` à la racine du dépôt configure tout : l'appli, le serveur (adresses `/api/…`), la base de stockage `DB` (créée automatiquement) et les rappels toutes les 15 minutes.

Dans Cloudflare : **Workers & Pages** › **Créer** › **Importer un dépôt** › choisir `sport-suivi-`, puis laisser la commande `npx wrangler deploy`. Chaque modification poussée sur GitHub redéploie le tout.

Vérification : `https://sport-suivi.VOTRE-SOUS-DOMAINE.workers.dev/api` doit afficher `{"ok":true,"app":"ApexFit",...}`.

## Installation manuelle (variante sans GitHub, environ 10 minutes)

1. **Créer le Worker**
   - Tableau de bord Cloudflare : **Compute (Workers)** › **Workers & Pages** › **Créer** › **Commencer par Hello World**.
   - Nom : `apexfit`, puis **Déployer**.

2. **Mettre le code**
   - Sur la page du Worker : **Modifier le code**.
   - Effacez tout, collez le contenu de [`worker.js`](worker.js), puis **Déployer**.

3. **Créer la base de stockage**
   - **Storage & Databases** › **Workers KV** › **Créer un espace de noms**.
   - Nom : `apexfit`.

4. **Relier la base au Worker**
   - Worker `apexfit` › **Paramètres** › **Liaisons** › **Ajouter** › **Espace de noms KV**.
   - Nom de la variable : `DB` (exactement, en majuscules). Espace de noms : `apexfit`.
   - **Déployer**.

5. **Programmer les rappels**
   - Worker `apexfit` › **Paramètres** › **Déclencheurs** (Trigger events) › **Ajouter** › **Déclencheur Cron**.
   - Expression : `*/15 * * * *` (toutes les 15 minutes).

6. **Vérifier**
   - Ouvrez `https://apexfit.VOTRE-SOUS-DOMAINE.workers.dev`.
   - Vous devez voir `{"ok":true,"app":"ApexFit",...}`.
   - Si la page parle de « Liaison KV manquante », refaites l'étape 4.

## Dans l'appli

**Profil** › **Paramètres** › **☁️ Serveur** :

1. Collez l'adresse du Worker, puis **Enregistrer** : un message vert confirme la connexion.
2. **Activer les notifications**. Sur iPhone, ouvrez l'appli depuis son icône sur l'écran d'accueil (iOS 16.4 ou plus récent).
3. **Sauvegarde en ligne** › **Activer** : notez le code secret. Sur un nouveau téléphone, choisissez **J'ai déjà un code**.

## Bon à savoir

- Les photos restent sur le téléphone : elles ne sont pas envoyées.
- Code secret perdu = sauvegarde illisible, y compris pour le propriétaire du serveur. C'est le principe du chiffrement.
- Pour tout arrêter : **Désactiver** les notifications et **Arrêter et effacer en ligne** dans l'appli, ou supprimer le Worker.

## Connexion Strava (facultative)

1. Sur https://www.strava.com/settings/api, créez une application :
   - Nom : `ApexFit` · Catégorie : `Training`
   - Site web : `https://sport-suivi.VOTRE-SOUS-DOMAINE.workers.dev`
   - Domaine de rappel d'autorisation : `sport-suivi.VOTRE-SOUS-DOMAINE.workers.dev`
2. Notez l'**ID client** et le **secret client**.
3. Cloudflare › Worker `sport-suivi` › **Paramètres** › **Variables et secrets** › ajoutez deux **secrets** :
   `STRAVA_ID` (l'ID client) et `STRAVA_SECRET` (le secret client).
4. Dans ApexFit : Profil › Paramètres › Montre, Strava et coach IA › **Connecter Strava**.

Une nouvelle application Strava ne fonctionne d'abord que pour son créateur ; pour d'autres utilisateurs, demandez une augmentation de la limite d'athlètes à Strava.
Règles Strava : les données importées ne sont montrées qu'au sportif lui-même (elles ne vont ni au coach ni aux classements).
