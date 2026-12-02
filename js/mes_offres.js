// Page reservée aux rôles "architecte" et "entreprise"
// L'architecte peut créer, modifier ou supprimer une offre, alors que l'entreprise peut seulement consulter une offre créé par l'architecte de la même entreprise
import { appelServeur, protegerPage, initNav } from "./commun.js";

const utilisateur = protegerPage();
initNav();

if (utilisateur.role === "architecte") {
	document.getElementById("lien-nouvelle-offre").style.display = "inline-block";
}

const offres = await appelServeur("/offres_dispo/mon-entreprise");
const liste = document.getElementById("liste");

if (offres.length === 0) {
	liste.innerHTML = "<p>Aucune offre pour le moment.</p>";
}

for (const offre of offres) {
	const carte = document.createElement("div");
	carte.className = "carte";
	let actions = ""

	if (utilisateur.role === "entreprise") {
		actions += "<a href='comparaison_IA.html?id=" + offre.id + "' class='bouton bouton-petit'>Voir les candidats</a> ";
	}

	if (utilisateur.role === "architecte") {
		actions +=
			"<a href='formulaire.html?id=" + offre.id + "' class='bouton bouton-secondaire bouton-petit'>Modifier</a> " +
			"<button class='bouton bouton-danger bouton-petit' data-id='" + offre.id + "'>Supprimer</button>";
	}

	carte.innerHTML =
		"<h3>" + offre.title + " <span class='badge'>" + offre.status + "</span></h3>" +
		"<p>" + (offre.place || "lieu non précisé") + " - Budget : " + (offre.budget || "?") + " €</p>" +
		actions;

	liste.appendChild(carte);
}

liste.addEventListener("click", async (evenement) => {
	if (evenement.target.tagName !== "BUTTON") return;
	if (!confirm("Supprimer cette offre ?")) return;

	const id = evenement.target.getAttribute("data-id");
	await appelServeur("/offres_dispo/" + id, "DELETE");
	window.location.reload();
});