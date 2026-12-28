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

## Version 0.8 — Mes banques (activation nécessaire)

Intégration Powens en lecture seule pour un espace personnel **à propriétaire unique**. Pas de connexion réelle tant que les secrets serveur et l’accès fournisseur ne sont pas configurés. Les soldes bancaires sont distincts du solde suivi localement; lecture de comptes courants, flux EUR comptabilisés sur 90 jours, sélection/import facultatif, protection des doublons et mode automatique explicite limité à la session ouverte. Les virements détectés et doublons possibles sont laissés à vérifier. Les comptes en devises autres que l’euro sont identifiés mais leurs montants ne sont pas intégrés. Le rafraîchissement de BUD n’accélère pas la synchronisation du fournisseur; pas de suivi en arrière-plan quand le site est fermé.

### Configuration réservée au propriétaire

1. Créer un compte dans la [console Powens](https://console.powens.com/), un domaine de test et un client. Autoriser exactement `https://bud-two.vercel.app/api/bank?action=callback` comme URI de retour. Pour tester, utiliser uniquement le connecteur de démonstration. La mise en production nécessite l’accord et les conditions du fournisseur. Vérifier la disponibilité de Revolut et de la caisse régionale Crédit Agricole dans le catalogue du domaine. N’activer que le produit d’information bancaire, pas d’initiation de paiement.
2. Sur un ordinateur de confiance, obtenir un jeton utilisateur permanent à partir du client : charger les variables `POWENS_DOMAIN`, `POWENS_CLIENT_ID`, `POWENS_CLIENT_SECRET` de manière sûre puis exécuter `node scripts/powens-init.cjs` **une seule fois**. La sortie est le jeton sensible `POWENS_USER_TOKEN`. Ne pas partager le jeton, les clés ou les identifiants bancaires dans GitHub, le chat ou le code. Voir [guide officiel](https://docs.powens.com/documentation/integration-guides/quick-start/add-a-first-user-and-connection).
3. Dans Vercel, variables sensibles de **Production uniquement** :
   - `BUD_BANK_MODE` = `sandbox` pour le bac à sable, `production` uniquement après validation fournisseur.
   - `POWENS_DOMAIN` = sous-domaine Powens (sans protocole).
   - `POWENS_CLIENT_ID` et `POWENS_USER_TOKEN` = client et utilisateur dédiés.
   - `POWENS_CONNECTOR_IDS` (facultatif) = identifiants numériques des connecteurs autorisés séparés par des virgules; sinon sélectionner dans le catalogue activé.
   - `BUD_BANK_ACCESS_KEY` et `BUD_BANK_SESSION_SECRET` = deux secrets indépendants, générés chacun avec `openssl rand -hex 32`. Le premier sert de code personnel BUD; le second signe les sessions. Ne jamais utiliser un mot de passe de banque. Garder les secrets privés et redéployer.
4. Dans BUD > Mes banques, déverrouiller avec le code BUD puis ouvrir le parcours officiel Powens, sélectionner chaque compte courant, valider personnellement le consentement, revenir dans BUD et vérifier les opérations. Utiliser Gérer / reconnecter pour la gestion et révocation du consentement. Verrouiller après usage. Ne pas configurer un domaine réel avant validation des parcours de test.
5. Les données consultées non importées restent en mémoire, les données importées restent dans le stockage local BUD. La suppression d'un enregistrement importé n'autorise pas son réimportation automatique. Le mode test ne peut pas importer des opérations dans BUD. Les réponses API ne sont pas mises en cache. Ce module n'est pas une authentification multi-utilisateur ou un service de stockage synchronisé entre appareils. Avant une exploitation de données réelles, vérifier avec le fournisseur le contrat, la protection des données et la couverture, et procéder à une revue de sécurité.

Tests : `node --test tests/*.test.cjs` (données simulées uniquement).
