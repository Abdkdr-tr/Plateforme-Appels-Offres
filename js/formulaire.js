// Sert à la fois pour créer une offre (pas de ?id dans l'URL) et à la fois pour la modifier (formulaire.html?id=3)
import { appelServeur, protegerPage, initNav } from "./commun.js";

protegerPage();
initNav();

const parametres = new URLSearchParams(window.location.search);
const idOffre = parametres.get("id");
const modeModification = Boolean(idOffre);

if (modeModification) {
	document.getElementById("titre-page").textContent = "Modifier l'offre";
	document.getElementById("champ-statut").style.display = "block";

	const offre = await appelServeur("/offres_dispo/" + idOffre);
	document.getElementById("titre").value = offre.title;
	document.getElementById("description").value = offre.description || "";
	document.getElementById("lieu").value = offre.place || "";
	document.getElementById("budget").value = offre.budget || "";
	document.getElementById("statut").value = offre.status;
}

document.getElementById("form-appel").addEventListener("submit", async (evenement) => {
	evenement.preventDefault();
	const erreur = document.getElementById("erreur");

	const donnees = {
		titre: document.getElementById("titre").value,
		description: document.getElementById("description").value,
		lieu: document.getElementById("lieu").value,
		budget: document.getElementById("budget").value,
		statut: document.getElementById("statut").value
	};

	try {
		if (modeModification) {
			donnees.statut = document.getElementById("statut").value;
			await appelServeur("/offres_dispo/" + idOffre, "PUT", donnees);
		} else {
			await appelServeur("/offres_dispo", "POST", donnees);
		}
		window.location.href = "mes_offres.html";
	} catch (erreurAttrapee) {
		erreur.textContent = erreurAttrapee.message;
		erreur.style.display = "block";
	}
});