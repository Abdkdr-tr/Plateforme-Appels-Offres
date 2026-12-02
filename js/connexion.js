import { appelServeur } from "./commun.js";

const form = document.getElementById("form-connexion");
const erreur = document.getElementById("erreur");
const bouton = document.getElementById("bouton-connexion");

form.addEventListener("submit", async (evenement) => {
	evenement.preventDefault();
	erreur.style.display = "none";
	bouton.disabled = true;

	try {
		const donnees = await appelServeur("/connexion", "POST", {
			email: document.getElementById("email").value,
			mot_de_passe: document.getElementById("mot-de-passe").value,
		});

		localStorage.setItem("token", donnees.token);
		localStorage.setItem("utilisateur", JSON.stringify(donnees.utilisateur));

		// Une fois connecté, on retourne à la page d'accueil
		window.location.href = "accueil.html";
	} catch (erreurAttrapee) {
		erreur.textContent = erreurAttrapee.message;
		erreur.style.display = "block";
		bouton.disabled = false;
	}
});