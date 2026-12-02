// Tout le monde qui s'inscrit ici devient une personne "btp" (potentielles candidats des offres)
// Après l'inscription, on redirige l'utilisateur vers la page de connexion (pas de connexion automatique)
import { appelServeur } from "./commun.js";

const form = document.getElementById("form-inscription");
const erreur = document.getElementById("erreur");
const bouton = document.getElementById("bouton-inscription");

form.addEventListener("submit", async (evenement) => {
	evenement.preventDefault();
	erreur.style.display = "none";
	bouton.disabled = true;

	try {
		await appelServeur("/inscription", "POST", {
			nom: document.getElementById("nom").value,
			prenom: document.getElementById("prenom").value,
			entreprise: document.getElementById("entreprise").value,
			email: document.getElementById("email").value,
			mot_de_passe: document.getElementById("mot-de-passe").value,
		});

		alert("Compte créé ! Vous pouvez maintenant vous connecter.");
		window.location.href = "connexion.html";
	} catch (erreurAttrapee) {
		erreur.textContent = erreurAttrapee.message;
		erreur.style.display = "block";
		bouton.disabled = false;
	}
});