# BUD

Première version d’un espace personnel de gestion budgétaire, en français.

## Fonctionnement

- Vue d’ensemble : jeu de cartes interactif, dernières transactions et pochettes mensuelles.
- Cartes : ajout et retrait de cartes fictives, suivi des dépenses enregistrées par carte.
- Transactions : saisie des revenus et dépenses, recherche et filtres.
- Pochettes : objectifs mensuels récurrents, mises de côté et retraits virtuels par mois.
- Paramètres : masquage des montants et réinitialisation de la démo.

## Développement

Site statique HTML/CSS/JavaScript sans dépendances. Dans le dossier racine :

```sh
python3 -m http.server 8000
```

Ouvrir http://localhost:8000.

## Déploiement Vercel

Importer le dépôt GitHub dans Vercel. Choisir le preset **Other**, laisser la commande de build vide et utiliser le dossier racine comme dossier de sortie. Aucun secret ni variable d’environnement n’est nécessaire.

## Limites de la version 0.1

Les données initiales sont fictives. Les changements sont enregistrés dans le stockage local du navigateur. Il n’y a pas d’authentification, de base de données distante, de connexion bancaire ni de transfert réel. N’enregistrer aucune donnée personnelle sensible, aucun numéro complet de carte, aucun cryptogramme ni identifiant bancaire. La connexion bancaire réelle, l’authentification et le stockage sécurisé nécessiteront une conception dédiée avant l’usage de données réelles.

## Application web installable (PWA)

BUD peut être ajouté à l’écran d’accueil depuis Safari sur iPhone ou Chrome sur Android. Le manifeste, les icônes et le service worker permettent un lancement en mode autonome. Seuls les fichiers publics de l’interface sont mis en cache et les mises à jour sont récupérées en priorité sur le réseau. Les données de démonstration restent locales et ne sont pas synchronisées entre appareils.

## Statistiques financières (v0.3)

- Calculs à partir des mêmes transactions et pochettes que la vue d'ensemble : montants en centimes, revenus, dépenses, solde net et solde cumulé.
- Graphiques interactifs sur 3, 6 ou 12 mois. Un clic sur un mois met à jour les indicateurs synchronisés ; une catégorie ouvre les transactions correspondantes.
- Variation comparée au mois précédent lorsque les données et le dénominateur sont disponibles. Le taux d'épargne net correspond à `(revenus - dépenses) / revenus`, pas à un rendement d'investissement. Le mois en cours est explicitement partiel.
- Une démonstration intacte reçoit cinq mois d'historique fictif, sans changement du solde courant ni des montants déjà mis de côté pour le mois courant. Les données personnalisées ne sont pas remplacées.
- Les animations respectent les préférences système de réduction des mouvements. Synchronisation locale entre les onglets du navigateur ; aucune synchronisation bancaire ni inter-appareils.

Tests des calculs et de la migration de démonstration :

```sh
node --test tests/statistics.test.cjs
```


## Version 0.4 — BUD Night

- Interface sombre premium en verre, cartes bancaires à proportions réalistes, six finitions.
- Catalogue de 13 nouvelles pochettes sans objectif imposé, ajoutées une seule fois sans écraser les allocations existantes. Recherche et filtres.
- Curseur précis, saisie au centime, raccourcis et aperçu du solde après versement/retrait. Les allocations sont virtuelles, enregistrées localement par mois.
- Cartes modifiables : alias, banque, réseau, type, couleur et quatre derniers chiffres facultatifs uniquement. Les transactions existantes sont éditables et associables à une carte. Aucun numéro complet, cryptogramme, connexion bancaire ou paiement.
- Les objectifs atteints sont calculés par pochette (les allocations sans objectif ne gonflent pas l’avancement des autres).

## Version 0.5 — Quick Edition

- Saisie express à l’accueil et aux transactions : montant, clavier optionnel, raccourcis, catégories, cartes, libellé et date.
- Favoris locaux réutilisables et supprimables; ils préremplissent une transaction sans l’enregistrer automatiquement.
- Sélecteur de mois par année et grille de mois, menus personnalisés pilotables au clavier.
- Montants positifs en vert, négatifs et dépenses en rouge, animation douce sur ajout et respect de la préférence de réduction des animations.

## Version 0.6 — Pilotage

- BUD Insights : prévision locale de fin de mois, scénario de variation, comparaison sur deux semaines, catégorie principale, alertes. Pas de modèle IA distant : calculs indicatifs selon les données saisies.
- Abonnements : échéances hebdomadaires, mensuelles ou annuelles, calendrier, charges annuelles, confirmation manuelle et association aux transactions. Aucun débit bancaire.
- Objectifs de projet : suivi déclaratif indépendant des pochettes, contribution mensuelle et estimation de date.
- Alertes locales et notifications génériques optionnelles (lorsque BUD est ouvert, sous réserve de support/permission).
- Scanner : OCR Tesseract.js 5.1.1 en mémoire dans le navigateur, chargé à la demande via CDN; le texte reconnu peut être corrigé avant de préremplir une opération. Pas d'envoi de l'image à un serveur OCR. La première reconnaissance nécessite la connexion.
- Relevés CSV : correspondance de colonnes, validation de lignes, suggestion de catégorie et aperçu des doublons avant confirmation. Connexion Open Banking automatique non configurée.

## Version 0.7 — Mobile

- Navigation fixe avec accès direct à l’accueil, aux transactions, aux pochettes, à la saisie express et au menu complet.
- Cartes en grand format sur mobile, sélection par balayage horizontal ou boutons précédent/suivant ; jeu de cartes préservé sur ordinateur.
- Saisie express repliable, clavier et cibles tactiles agrandis, formulaires en panneau inférieur et menus adaptés à l’espace disponible.
- Zones sûres iOS/Android, visibilité du clavier mobile, préférence de réduction des animations, et cache PWA v7.
- Aucun changement au stockage ni aux calculs financiers. Installation sur écran d’accueil depuis les paramètres de BUD.
- Tests : `node --test tests/*.test.cjs`. Pour le parcours navigateur, lancer un serveur local (`python -m http.server 8765`) puis `node tests/mobile-smoke.cjs` avec Playwright/Chromium installés (variable `CHROMIUM_PATH` si nécessaire).

### Version 0.7.1 — Création d’abonnement

Formulaire visuel avec modèles facultatifs sans prix prérempli, saisie décimale et montants rapides, fréquence tactile, raccourcis de date, sélection de carte et aperçu dynamique du coût mensuel/annuel et des trois prochaines échéances. Le modèle de données et la logique de paiement restent inchangés.

## Version 0.8.1 — Mes banques (Enable Banking)

Application personnelle à propriétaire unique. Lecture seule des comptes courants EUR, import explicite des opérations comptabilisées sur 90 jours avec référence stable, dédoublonnage, mode automatique limité à la session ouverte. Le budget et les imports restent locaux. Connexions par appareil, conservées dans un cookie chiffré HttpOnly, renouvellement du consentement selon la banque. Aucun paiement.

1. Créer un compte [Enable Banking](https://enablebanking.com/sign-in/) et une application **Sandbox**. Enregistrer exactement `https://bud-two.vercel.app/api/bank` comme URL de retour. Pour les comptes réels, créer une application de production **restreinte à usage personnel** et associer uniquement ses propres comptes dans la console. Lire [les conditions](https://enablebanking.com/terms/) et [le guide officiel](https://enablebanking.com/docs/api/linked-accounts/). 
2. Générer une clé RSA et un certificat depuis un ordinateur de confiance selon [la documentation API](https://enablebanking.com/docs/api/reference/). Uploader uniquement le certificat public, jamais la clé privée. Les secrets ne doivent jamais être copiés dans GitHub ou le chat.
3. Dans Vercel > Settings > Environment Variables (Production uniquement) :
   - `BUD_BANK_MODE` : sandbox ou production selon l'application enregistrée.
   - `ENABLE_BANKING_APP_ID` : identifiant de l'application.
   - `ENABLE_BANKING_PRIVATE_KEY` : clé RSA PEM privée (sensitive).
   - `BUD_BANK_ACCESS_KEY`, `BUD_BANK_SESSION_SECRET` : deux secrets indépendants de 64 caractères hexadécimaux, générés chacun par `openssl rand -hex 32`. Le premier déverrouille BUD, le second chiffre les références de session et signe les cookies. Ne jamais utiliser un mot de passe bancaire.
4. Redéployer. Dans BUD > Mes banques, déverrouiller, sélectionner la banque puis valider le consentement sur le site officiel. Le catalogue est obtenu directement auprès du fournisseur. En production, seuls Revolut et Crédit Agricole sont proposés. Le flux ne contient aucune initiation de paiement. Les comptes non EUR ou sans identifiant stable ne sont pas importés. 
5. Tester avec le bac à sable avant tout accès réel. Une revue de sécurité est nécessaire avant une exploitation réelle. Les références de sessions ne sont pas synchronisées entre appareils; les comptes doivent être à nouveau autorisés sur un autre appareil. Les transactions importées restent locales même après révocation. 

Tests : `node --test tests/*.test.cjs` (données simulées uniquement).

## Version 0.8.3 — Production personnelle séparée
Les paramètres sandbox restent inchangés. Pour la production, configurer uniquement côté serveur les variables `ENABLE_BANKING_PRODUCTION_APP_ID`, `ENABLE_BANKING_PRODUCTION_PRIVATE_KEY`, `BUD_BANK_PRODUCTION_SESSION_SECRET` (64 hex aléatoires), `BUD_BANK_PRODUCTION_ACCESS_KEY` (64 hex aléatoires ou mot de passe unique aléatoire de 32 à 128 caractères ASCII avec majuscules, minuscules, chiffres et symboles). Ne basculer `BUD_BANK_MODE` sur production qu’après configuration et validation des comptes personnels. Le code protège l’API bancaire, pas les transactions déjà importées dans le stockage local. Les notices sont disponibles sur /privacy.html et /terms.html.
