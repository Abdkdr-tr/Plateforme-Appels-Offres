// Remplit la base avec des données de démonstration 100 % fictives,
// pour pouvoir tester chaque rôle sans toucher à de vraies données.
// Utilisation : npm run seed   (puis npm start)
import bcrypt from "bcryptjs";
import database from "better-sqlite3";

const db = new database(process.env.DB_PATH || "site.db");

// On lance d'abord app.js une fois si les tables n'existent pas encore
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").all();
if (tables.length === 0) {
	console.log("Lancez d'abord `npm start` une première fois pour créer les tables, puis relancez `npm run seed`.");
	process.exit(1);
}

const MDP_DEMO = "demo1234";
const hash = await bcrypt.hash(MDP_DEMO, 10);

const comptes = [
	["architecte@demo.fr", "architecte", "Alice", "Martin", "Groupe Exemple"],
	["entreprise@demo.fr", "entreprise", "Bruno", "Durand", "Groupe Exemple"],
	["btp1@demo.fr", "btp", "Chloé", "Petit", "Bâtiments Fictifs SARL"],
	["btp2@demo.fr", "btp", "David", "Moreau", "Constructions Imaginaires"],
];

const insererUtilisateur = db.prepare(
	"INSERT OR IGNORE INTO users (email, password, role, firstname, lastname, company) VALUES (?, ?, ?, ?, ?, ?)"
);
for (const [email, role, prenom, nom, entreprise] of comptes) {
	insererUtilisateur.run(email, hash, role, prenom, nom, entreprise);
}

const architecte = db.prepare("SELECT id FROM users WHERE email = ?").get("architecte@demo.fr");

if (db.prepare("SELECT COUNT(*) AS n FROM offers").get().n === 0) {
	const insererOffre = db.prepare(
		"INSERT INTO offers (title, description, place, budget, status, company, architect_id) VALUES (?, ?, ?, ?, ?, ?, ?)"
	);
	insererOffre.run("Rénovation d'une façade", "Ravalement et isolation par l'extérieur d'un immeuble de 4 étages.", "Ville A", 120000, "publie", "Groupe Exemple", architecte.id);
	insererOffre.run("Construction d'un local technique", "Local de 40 m² avec raccordements électriques.", "Ville B", 45000, "publie", "Groupe Exemple", architecte.id);
}

console.log("Données de démonstration ajoutées.");
console.log(`Comptes : architecte@demo.fr, entreprise@demo.fr, btp1@demo.fr, btp2@demo.fr (mot de passe : ${MDP_DEMO})`);
