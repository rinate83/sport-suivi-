# Registre des traitements — Bogatyr (RGPD art. 30)

Tenu par l’éditeur (particulier, non professionnel). Mis à jour le 4 décembre 2026 (v9.7).

## Principe général
Toutes les données sont stockées **sur l’appareil de l’utilisateur** (localStorage, IndexedDB). Ce stockage local, à des fins personnelles et sans accès de l’éditeur, n’est pas un traitement par l’éditeur. Les traitements ci-dessous concernent uniquement les fonctions en ligne **facultatives**, activées après accord explicite (`consentOk()`), retirables à tout moment (`privRevoke()`), avec effacement global (`wipeAll()`).

| # | Traitement | Données | Base légale | Destinataires / sous-traitants | Durée | Sécurité |
|---|---|---|---|---|---|---|
| 1 | Sauvegarde en ligne | Bloc chiffré (AES-256-GCM, clé dérivée du code utilisateur), taille, date, identifiant d’appareil aléatoire | Consentement explicite (6.1.a, 9.2.a) | Cloudflare (Workers KV, US, DPF) | Jusqu’au retrait ; 13 mois sans mise à jour (TTL KV) | Chiffrement de bout en bout, identifiant = empreinte du code |
| 2 | Rappels | Point de terminaison push, fuseau, jours/heures | Consentement | Cloudflare ; services push Apple/Google | Jusqu’au retrait ; 13 mois | Aucune donnée de santé |
| 3 | Groupes / classement | Pseudo, avatar, statistiques agrégées (hors Strava) | Consentement | Cloudflare ; membres des groupes | Jusqu’au retrait ; 13 mois | Clé d’auth hachée (SHA-256) |
| 4 | Coach | Données cochées, chiffrées avec la clé du code coach | Consentement explicite | Cloudflare ; le coach | Jusqu’au départ ; 13 mois | Chiffrement de bout en bout |
| 5 | Strava | Jetons OAuth, id et prénom athlète | Consentement | Cloudflare ; Strava (US) | Jusqu’à la déconnexion ; 13 mois | Activités non stockées côté serveur |
| 6 | Coach IA | Questions + résumé d’entraînement | Consentement explicite | Fournisseur choisi par l’utilisateur (clé personnelle), appel direct depuis l’appareil | Selon le fournisseur | Aucun passage par le serveur Bogatyr |
| 7 | Journaux techniques | Adresse IP (limitation des abus, en mémoire), journaux Cloudflare | Intérêt légitime (sécurité) | Cloudflare | Quelques minutes (mémoire) / quelques jours (journaux) | — |

## Droits des personnes
- Accès / portabilité : export JSON (« Tout sauvegarder »).
- Effacement : « Supprimer toutes mes données » (appareil + serveur) ou retrait par fonction.
- Contact : issues GitHub du dépôt (à remplacer par une adresse e-mail dédiée).

## Violation de données
En cas d’incident sur le serveur : notifier la CNIL sous 72 h si risque pour les personnes (art. 33). Les blocs chiffrés de bout en bout limitent fortement le risque (données illisibles).

## Points restant à traiter
- Adresse e-mail de contact dédiée (remplacer le lien GitHub dans `confidentialite.html`, `mentions-legales.html`, `src/base/29-confidentialite.js` / `src/fonctions/confidentialite.js`).
- Hébergement de données de santé (HDS) : a priori non applicable (pas d’activité de prévention, diagnostic ou soins, données chiffrées illisibles par l’hébergeur) ; à confirmer par un juriste avant une diffusion commerciale.
- Si l’appli devient commerciale (abonnement, publicité) : revoir les bases légales, identité complète de l’éditeur, CGU/CGV.
