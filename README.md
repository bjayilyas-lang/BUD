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
