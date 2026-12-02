# Plateforme web de gestion d'appels d'offres

> Projet réalisé au cours de mon stage de développeur chez **Scheidt & Bachmann France** (juillet-août 2026), dans le cadre de ma deuxième année de BUT en Informatique (IUT de Villetaneuse), à partir du cahier des charges d'un vrai projet de l'entreprise.

Dans le bâtiment, les appels d'offres sont longs et demandent beaucoup de ressources. Cette plateforme **centralise les appels d'offres entre entreprises** : des architectes publient des offres pour le compte de leur entreprise, des sociétés du BTP y répondent, et l'entreprise **compare les candidatures** à l'aide d'une note expliquée. Elle peut ensuite retenir ou refuser chaque candidat.

![Comparaison des candidatures](docs/comparaison.png)

## Fonctionnalités

- **Inscription et connexion** sécurisées : mots de passe hachés avec **bcrypt**, sessions par jeton **JWT** valable 8 h. Un jeton expiré renvoie l'utilisateur vers la page de connexion.
- **4 rôles**, dont les droits sont contrôlés **côté serveur** :

| Rôle | Ce qu'il peut faire |
|---|---|
| `btp` | Consulter les offres, y répondre par un formulaire (prix, délai, message), suivre, modifier ou supprimer ses candidatures |
| `architecte` | Créer, modifier et supprimer les offres de son entreprise |
| `entreprise` | Voir les candidatures reçues, les comparer, **retenir** ou **refuser** un candidat (retenir un candidat clôture l'offre) |
| `admin` | Gérer les utilisateurs : création, modification, suppression et attribution des rôles |

- **Comparaison assistée** des candidatures, avec une note sur 100 :
  - **prix** (40 %) : le moins cher obtient 100 ;
  - **délai** (30 %) : le plus rapide obtient 100 ;
  - **solidité de l'entreprise** (30 %), calculée avec l'API publique [Recherche d'entreprises](https://recherche-entreprises.api.gouv.fr) : entreprise active, ancienneté, résultat net du dernier bilan.

  Les données sont affichées **à côté** de la note, avec une légende qui explique le calcul : l'outil **aide à la décision, il ne la prend pas**.

| Accueil | Détail d'une offre |
|---|---|
| ![Accueil](docs/accueil.png) | ![Détail d'une offre](docs/detail-offre.png) |

| Offres publiées | Gestion des utilisateurs (admin) |
|---|---|
| ![Offres](docs/offres.png) | ![Utilisateurs](docs/utilisateurs.png) |

## Stack technique

- **Back-end** : Node.js, Express 5, API REST
- **Base de données** : SQLite (`better-sqlite3`), dans un simple fichier local. C'était plus pratique que PostgreSQL dans mon contexte.
- **Authentification** : JWT (`jsonwebtoken`) et `bcryptjs`
- **Front-end** : HTML, CSS et JavaScript (modules ES), une page et un script par écran
- **API externe** : Recherche d'entreprises (API publique de l'État, sans clé)

## Lancer le projet

```bash
npm install
cp .env.example .env              # puis définir JWT_SECRET (et ADMIN_PASSWORD si besoin)
node --env-file=.env app.js       # crée la base et le compte admin, sur http://localhost:8000
npm run seed                      # (dans un autre terminal) ajoute des comptes et des offres de démonstration
```

Comptes de démonstration (données 100 % fictives) :

| Rôle | Email | Mot de passe |
|---|---|---|
| admin | admin@demo.fr | `password123` (ou `ADMIN_PASSWORD`) |
| architecte | architecte@demo.fr | `demo1234` |
| entreprise | entreprise@demo.fr | `demo1234` |
| btp | btp1@demo.fr / btp2@demo.fr | `demo1234` |

## Structure

```
app.js        Serveur Express : routes API, rôles, JWT, calcul des notes
seed.js       Données de démonstration fictives
html/         Pages (accueil, connexion, offres, candidatures, comparaison, utilisateurs…)
js/           Un script par page + commun.js (appel serveur, barre de navigation, protection des pages)
css/          Feuille de style
```

## 🔒 Confidentialité

Ce dépôt ne contient **aucune donnée réelle**. La base de données utilisée pendant le stage n'est pas publiée, et la clé secrète JWT a été sortie du code (variable d'environnement). Toutes les données visibles sur les captures sont fictives et viennent de `npm run seed`. Pour tester la plateforme, lancez-la de votre côté avec ces données de démonstration ou vos propres comptes.

## Ce que j'en retiens

Au début, j'avais compris « appel d'offres » comme une offre d'emploi avec des candidats. C'est en analysant les rôles demandés (BTP, architecte, entreprise) que j'ai compris qu'il s'agissait d'une relation **entre entreprises**. Leçon : un bon code qui répond à la mauvaise question ne sert à rien. Il faut comprendre le métier de l'utilisateur avant d'écrire la première ligne.

---
*Auteur : Kadir Cassel - BUT Informatique, IUT de Villetaneuse*
