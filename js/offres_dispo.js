// Liste publique des offres
// Cliquer sur une offre est possible sans être connecté, mais offre.html redirigera vers la connexion si besoin
import { appelServeur, utilisateurConnecte, initNav } from "./commun.js";

initNav();

if (!utilisateurConnecte()) {
	document.getElementById("message-connexion").style.display = "block";
}

const offres = await appelServeur("/offres_dispo/publiees");
const liste = document.getElementById("liste");

if (offres.length === 0) {
	liste.innerHTML = "<p>Aucune offre publiée pour le moment.</p>";
}

for (const offre of offres) {
	const lien = document.createElement("div");
	lien.className = "carte";
	lien.innerHTML =
		`<h3><a href="offre.html?id=${offre.id}"> ${offre.title}</a></h3>
		<p>${(offre.company || "Entreprise non précisée") + " - " + (offre.place || "lieu non précisé")}</p>
		<p>Budget : ${(offre.budget || "?")}€</p>`
	liste.appendChild(lien);
}