import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import database from "better-sqlite3";

const db = new database(process.env.DB_PATH || "site.db");

db.prepare(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
	role TEXT NOT NULL,
	firstname TEXT NOT NULL,
	lastname TEXT NOT NULL,
	company TEXT
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS offers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT,
	description TEXT,
	place TEXT,
	budget NUMERIC,
	status TEXT,
	company TEXT,
	architect_id INTEGER
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
	offer_id INTEGER,
	btp_id INTEGER,
	price NUMERIC,
	delay INTEGER,
	message TEXT,
	status TEXT
  )
`).run();

// Insérer
if (db.prepare("SELECT * FROM users").all().length === 0) {
	// Compte administrateur de démonstration (à changer via la variable ADMIN_PASSWORD)
	const motDePasseHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || "password123", 10);
	db.prepare("INSERT INTO users (email, password, role, firstname, lastname, company) VALUES (?, ?, ?, ?, ?, ?)").run("admin@demo.fr", motDePasseHash, "admin", "admin", "test", "");
}

const app = express();

// "html/" contient les pages, "css/" les styles, "js/" les scripts
// On ne sert que ces 3 dossiers (et pas la racine du projet) pour ne jamais exposer site.db ou app.js
app.use(express.static("html"));
app.use("/css", express.static("css"));
app.use("/js", express.static("js"));
app.use(express.json());

app.get("/", (requete, reponse) => {
	reponse.redirect("/accueil.html");
});

// Clé de signature des JWT : à définir dans la variable d'environnement JWT_SECRET
const CLE_SECRETE = process.env.JWT_SECRET || "cle_de_developpement_a_changer";
if (!process.env.JWT_SECRET) {
	console.warn("JWT_SECRET non défini : utilisation d'une clé de développement (à ne pas utiliser en production).");
}

/* ===============================
   CONNEXION (token + rôles)
   =============================== */

// Vérifie que la personne est connectée. Si oui, on continue et on peut utiliser requete.utilisateur dans la suite de la route
function estConnecte(requete, reponse, suite) {
	const entete = requete.headers.authorization;

	if (!entete) {
		return reponse.status(401).json({ erreur: "Vous devez être connecté." });
	}

	const token = entete.split(" ")[1];

	try {
		requete.utilisateur = jwt.verify(token, CLE_SECRETE);
		suite();
	} catch (erreur) {
		reponse.status(401).json({ erreur: "Connexion expirée, reconnectez-vous." });
	}
}

// Vérifie que la personne connectée à un des rôles donnés
function aLeRole(roles) {
	return function (requete, reponse, suite) {
		if (!roles.includes(requete.utilisateur.role)) {
			return reponse.status(403).json({ erreur: "Action non autorisée." });
		}
		suite();
	};
}


/* ===============================
   INSCRIPTION / CONNEXION
   =============================== */

// Tout le monde qui s'inscrit devient une personne "btp" (candidat)
// Les comptes architecte, entreprise et admin sont crées par un administrateur depuis la page utilisateurs.html
app.post("/inscription", async (requete, reponse) => {
	const { nom, prenom, email, mot_de_passe, entreprise } = requete.body;

	if (!nom || !prenom || !email || !mot_de_passe || !entreprise) {
		return reponse.status(400).json({ erreur: "Nom, Prénom, email, mot de passe et entreprise sont obligatoires." });
	}

	const existe = await db.prepare("SELECT id FROM users WHERE email = ?").all(email);
	if (existe.length > 0) {
		return reponse.status(400).json({ erreur: "Cet email est déjà utilisé." });
	}

	const motDePasseHash = await bcrypt.hash(mot_de_passe, 10);

	await db.prepare(
		"INSERT INTO users (lastname, firstname, email, password, role, company) VALUES (?, ?, ?, ?, 'btp', ?)"
		).run(nom, prenom, email, motDePasseHash, entreprise);

	reponse.json({ message: "Compte créé, vous pouvez maintenant vous connecter." });
});

app.post("/connexion", async (requete, reponse) => {
	const { email, mot_de_passe } = requete.body;

	const utilisateur = await db.prepare("SELECT * FROM users WHERE email = ?").get(email);

	if (!utilisateur) {
		return reponse.status(401).json({ erreur: "Ce compte n'existe pas." });
	}

	const motDePasseCorrect = await bcrypt.compare(mot_de_passe, utilisateur.password);
	if (!motDePasseCorrect) {
		return reponse.status(401).json({ erreur: "Mot de passe incorrect." });
	}

	const donneesUtilisateur = {
		id: utilisateur.id,
		nom: utilisateur.lastname,
		prenom: utilisateur.firstname,
		email: utilisateur.email,
		role: utilisateur.role,
		entreprise: utilisateur.company
	};
	const token = jwt.sign(donneesUtilisateur, CLE_SECRETE, { expiresIn: "8h" });

	reponse.json({ token, utilisateur: donneesUtilisateur });
});


/* ===============================
   OFFRES
   =============================== */

// Liste publique des offres publiées : visible sans être connecté
app.get("/offres_dispo/publiees", async (requete, reponse) => {
	const resultat = await db.prepare("SELECT * FROM offers WHERE status = 'publie' ORDER BY id DESC").all();
	reponse.json(resultat);
});

// Les offres de l'entreprise de la personne connectée (architecte ou entreprise)
app.get("/offres_dispo/mon-entreprise", estConnecte, aLeRole(["architecte", "entreprise"]), async (requete, reponse) => {
	const resultat = await db.prepare("SELECT * FROM offers WHERE company = ? ORDER BY id DESC").all(requete.utilisateur.entreprise);
	reponse.json(resultat);
});

// Détail d'une offre => Seuls les btp, architectes et entreprises peuvent voir les détails d'une offre
app.get("/offres_dispo/:id", estConnecte, aLeRole(["btp", "architecte", "entreprise"]), async (requete, reponse) => {
	const resultat = await db.prepare("SELECT * FROM offers WHERE id = ?").get(requete.params.id);

	if (!resultat) {
		return reponse.status(404).json({ erreur: "Offre introuvable." });
	}

	reponse.json(resultat);
});

// Création d'une offre par un architecte, pour l'entreprise pour laquelle il travaille
app.post("/offres_dispo", estConnecte, aLeRole(["architecte"]), async (requete, reponse) => {
	const { titre, description, lieu, budget, statut } = requete.body;

	if (!titre) {
		return reponse.status(400).json({ erreur: "Le titre est obligatoire." });
	}

	db.prepare(
		"INSERT INTO offers (title, description, place, budget, company, status, architect_id) VALUES (?, ?, ?, ?, ?, ?, ?)"
		).run(titre, description || null, lieu || null, budget || null, requete.utilisateur.entreprise, statut, requete.utilisateur.id
	);

	const resultat = await db.prepare("SELECT * FROM offers").all();

	reponse.json(resultat);
});

// Modification d'une offre uniquement par un architecte
app.put("/offres_dispo/:id", estConnecte, aLeRole(["architecte"]), async (requete, reponse) => {
	const { titre, description, lieu, budget, statut } = requete.body;

	db.prepare(
		"UPDATE offers SET title = ?, description = ?, place = ?, budget = ?, status = ? WHERE id = ?"
		).run(titre, description, lieu, budget, statut, requete.params.id
	);

	const resultat = await db.prepare("SELECT * FROM offers").all();
	reponse.json(resultat);
});

// Suppression d'une offre uniquement par un architecte
app.delete("/offres_dispo/:id", estConnecte, aLeRole(["architecte"]), async (requete, reponse) => {
	await db.prepare("DELETE FROM offers WHERE id = ?").run(requete.params.id);
	reponse.json({ message: "Offre supprimée." });
});


/* ===============================
   CANDIDATURES
   =============================== */

// Une personne connectée envoie une candidature à une offre
app.post("/candidatures", estConnecte, async (requete, reponse) => {
	const { offre_id, prix, delai, message } = requete.body;

	if (!offre_id || !prix || !delai) {
		return reponse.status(400).json({ erreur: "Offre, prix et délai sont obligatoires." });
	}

	try {
		db.prepare(
			"INSERT INTO applications (offer_id, btp_id, price, delay, message) VALUES (?, ?, ?, ?, ?)"
			).run(offre_id, requete.utilisateur.id, prix, delai, message || null
		);

		const resultat = await db.prepare("SELECT * FROM applications").all();

		reponse.json(resultat);
	} catch (erreur) {
		reponse.status(400).json({ erreur: "Vous avez déjà candidaté à cette offre." });
	}
});

// Mes candidatures (Page de Suivi)
app.get("/mes-candidatures", estConnecte, async (requete, reponse) => {
	const resultat = await db.prepare(
		`SELECT applications.*, offers.title AS offre_titre
		 FROM applications
		 JOIN offers ON offers.id = applications.offer_id
		 WHERE applications.btp_id = ?
		 ORDER BY offers.id DESC`
		).all(requete.utilisateur.id
	);

	reponse.json(resultat);
});

// Je modifie ma propre candidature (prix, délai, message)
app.put("/candidatures/:id", estConnecte, async (requete, reponse) => {
	const { prix, delai, message } = requete.body;

	// On vérifie que la candidature appartient bien à la personne connectée
	const existante = await db.prepare("SELECT * FROM applications WHERE id = ?").all(requete.params.id);
	if (existante.length === 0 || existante[0].btp_id !== requete.utilisateur.id) {
		return reponse.status(403).json({ erreur: "Cette candidature ne vous appartient pas." });
	}

	db.prepare(
		"UPDATE applications SET price = ?, delay = ?, message = ? WHERE id = ?"
		).run(prix, delai, message, requete.params.id
	);

	const resultat = await db.prepare("SELECT * FROM applications").get();
	reponse.json(resultat);
});

// Je supprime ma propre candidature
app.delete("/candidatures/:id", estConnecte, async (requete, reponse) => {
	const existante = await db.prepare("SELECT * FROM applications WHERE id = ?").all(requete.params.id);
	if (existante.length === 0 || existante[0].btp_id !== requete.utilisateur.id) {
		return reponse.status(403).json({ erreur: "Cette candidature ne vous appartient pas." });
	}

	await db.prepare("DELETE FROM applications WHERE id = ?").run(requete.params.id);
	reponse.json({ message: "Candidature supprimée." });
});

// Toutes les candidatures reçues pour une offre, seule l'entreprise peut y accéder
app.get("/candidatures/:offreId", estConnecte, aLeRole(["entreprise"]), async (requete, reponse) => {
	const resultat = await db.prepare(
		`SELECT applications.*, users.lastname, users.firstname, users.company
		 FROM applications
		 JOIN users ON users.id = applications.btp_id
		 WHERE applications.offer_id = ?`
		).all(requete.params.offreId
	);

	reponse.json(resultat);
});

// L'entreprise retient ou refuse une candidature
app.put("/candidatures/:id/statut", estConnecte, aLeRole(["entreprise"]), async (requete, reponse) => {
	const {statut, offreId} = requete.body;

	if (offreId !== null) {
		if (statut === "tout refusee") {
			db.prepare(
				"UPDATE applications SET status = 'refusee' WHERE offer_id = ?"
				).run(offreId
			);
		} else if (statut === "retenue") {
			db.prepare(
				"UPDATE applications SET status = 'retenue' WHERE id = ?"
				).run(requete.params.id
			);

			db.prepare(
				"UPDATE applications SET status = 'refusee' WHERE offer_id = ? AND status != 'retenue'"
				).run(offreId
			);

			db.prepare(
				"UPDATE offers SET status = 'cloture' WHERE id = ?"
				).run(offreId
			);
		}
	} else {
		db.prepare(
			"UPDATE applications SET status = 'refusee' WHERE id = ?"
			).run(requete.params.id
		);
	}

	const resultat = await db.prepare("SELECT * FROM applications").get();

	reponse.json(resultat);
});


/* ===============================
   COMPARAISON (note sur 100)
   =============================== */

// Analyse la fiabilité d'une entreprise via l'API "Recherche d'Entreprises"
// (recherche-entreprises.api.gouv.fr). C'est une API publique et gratuite du
// gouvernement français, sans clé d'accès nécessaire, qui regroupe les mêmes
// sources que societe.com (INSEE, INPI, BODACC). On ne peut pas utiliser
// l'API de societe.com elle-même : elle est payante et nécessite un compte
// professionnel avec une clé obtenue sur devis.
async function noteSoliditeSimulee(nomEntreprise) {
	try {
		const url = "https://recherche-entreprises.api.gouv.fr/search?q=" + encodeURIComponent(nomEntreprise || "") + "&per_page=1";
		const reponseApi = await fetch(url);
		const donneesApi = await reponseApi.json();
		const entreprise = donneesApi.results && donneesApi.results[0];

		if (!entreprise) {
			return 50; // entreprise introuvable sur l'API : note neutre par défaut
		}

		let note = 50;

		// entreprise toujours active (non fermée) : bon signe de fiabilité
		if (entreprise.etat_administratif === "A") {
			note += 20;
		}

		// plus l'entreprise est ancienne, plus elle est considérée fiable (jusqu'à +15)
		if (entreprise.date_creation) {
			const anneesAnciennete = new Date().getFullYear() - Number(entreprise.date_creation.substring(0, 4));
			note += Math.min(anneesAnciennete, 15);
		}

		// dernier bilan financier connu, si résultat net positif : +15
		const dernieresFinances = entreprise.finances && Object.values(entreprise.finances).pop();
		if (dernieresFinances && dernieresFinances.resultat_net > 0) {
			note += 15;
		}

		return Math.min(Math.round(note), 100);
	} catch (erreur) {
		console.log("Erreur API entreprise :", erreur.message);
		return 50; // en cas d'erreur reseau, on ne bloque pas la comparaison
	}
}

app.get("/comparaison/:offreId", estConnecte, aLeRole(["entreprise"]), async (requete, reponse) => {
	const candidatures = await db.prepare(
		`SELECT applications.*, users.lastname, users.firstname, users.company
		 FROM applications
		 JOIN users ON users.id = applications.btp_id
		 WHERE applications.offer_id = ?
		 AND (applications.status IS NULL OR applications.status = 'retenue')`
		).all(requete.params.offreId
	);

	if (candidatures.length === 0) {
		return reponse.json([]);
	}

	// On cherche le prix et le délai minimale parmis tous les candidats de l'offre
	let prixMin = candidatures[0].price;
	let delaiMin = candidatures[0].delay;
	for (const c of candidatures) {
		if (c.price < prixMin) prixMin = c.price;
		if (c.delay < delaiMin) delaiMin = c.delay;
	}


	for (const c of candidatures) {
		const noteSurLePrix = (prixMin / c.price) * 100;
		const noteSurLeDelai = (delaiMin / c.delay) * 100;
		c.solidite = await noteSoliditeSimulee(c.company || c.lastname);
		c.note = Math.round(noteSurLePrix * 0.4 + noteSurLeDelai * 0.3 + c.solidite * 0.3);
	}

	candidatures.sort((a, b) => b.note - a.note);
	reponse.json(candidatures);
});


/* ===============================
   UTILISATEURS (admin)
   =============================== */

// Liste des utilisateurs existants
app.get("/utilisateurs", estConnecte, aLeRole(["admin"]), async (requete, reponse) => {
	const resultat = await db.prepare("SELECT id, lastname, firstname, email, role, company FROM users").all();
	reponse.json(resultat);
});

// Création d'un nouvel utilisateur
app.post("/utilisateurs", estConnecte, aLeRole(["admin"]), async (requete, reponse) => {
	const { nom, prenom, email, mdp, role, entreprise } = requete.body;
	const mdpHash = await bcrypt.hash(mdp, 10);

	db.prepare(
		"INSERT INTO users (lastname, firstname, email, password, role, company) VALUES (?, ?, ?, ?, ?, ?)"
		).run(nom, prenom, email, mdpHash, role, entreprise || null
	);

	const resultat = await db.prepare("SELECT id, lastname, firstname, email, role, company FROM users").get();
	reponse.json(resultat);
});

// Modification d'un utilisateur (par exemple lui donner le rôle architecte)
app.put("/utilisateurs/:id", estConnecte, aLeRole(["admin"]), async (requete, reponse) => {
	const { nom, prenom, email, mdp, role, entreprise } = requete.body;

	if (mdp.trim() !== "") {
		const mdpHash = await bcrypt.hash(mdp, 10);

		db.prepare(
			"UPDATE users SET lastname = ?, firstname = ?, email = ?, password = ?, role = ?, company = ? WHERE id = ?"
			).run(nom, prenom, email, mdpHash, role, entreprise, requete.params.id
		);
	} else {
		db.prepare(
			"UPDATE users SET lastname = ?, firstname = ?, email = ?, role = ?, company = ? WHERE id = ?"
			).run(nom, prenom, email, role, entreprise, requete.params.id
		);
	}

	const resultat = await db.prepare("SELECT id, lastname, firstname, email, role, company FROM users").get();
	reponse.json(resultat);
});

app.delete("/utilisateurs/:id", estConnecte, aLeRole(["admin"]), async (requete, reponse) => {
	await db.prepare("DELETE FROM users WHERE id = ?").run(requete.params.id);
	reponse.json({ message: "Utilisateur supprimé." });
});


const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
	console.log(`Serveur lancé sur http://localhost:${PORT}`);
});