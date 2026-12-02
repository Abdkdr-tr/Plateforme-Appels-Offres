// Page protégée => si personne n'est connectée, protegerPage() renvoie directement vers la page de connexion
import { appelServeur, protegerPage, initNav } from "./commun.js";

const utilisateur = protegerPage();
initNav();

const parametres = new URLSearchParams(window.location.search);
const idOffre = parametres.get("id");

const offre = await appelServeur("/offres_dispo/" + idOffre);

document.getElementById("detail-offre").innerHTML =
	"<h1>" + offre.title + " <span class='badge'>" + offre.status + "</span></h1>" +
	"<div class='carte'>" +
	"<p><b>Entreprise :</b> " + (offre.company || "non précisée") + "</p>" +
	"<p><b>Lieu :</b> " + (offre.place || "non précisé") + "</p>" +
	"<p><b>Budget :</b> " + (offre.budget || "?") + " €</p>" +
	(offre.description ? "<p><b>Description :</b><br/>" + offre.description + "</p>" : "") +
	"</div>";

// Seule une personne avec le rôle "btp" peut candidater
if (utilisateur.role === "btp" && offre.status === "publie") {
	const mesCandidatures = await appelServeur("/mes-candidatures");
	const dejaEnvoyee = mesCandidatures.some((c) => c.offer_id === Number(idOffre));

	if (!dejaEnvoyee) {
		document.getElementById("carte-candidature").style.display = "block";

		document.getElementById("form-candidature").addEventListener("submit", async (evenement) => {
			evenement.preventDefault();
			const erreurCandidature = document.getElementById("erreur-candidature");

			try {
				await appelServeur("/candidatures", "POST", {
					offre_id: Number(idOffre),
					prix: document.getElementById("prix").value,
					delai: document.getElementById("delai").value,
					message: document.getElementById("message").value,
				});
				alert("Candidature envoyée !");
				window.location.href = "mes_candidatures.html";
			} catch (erreur) {
				erreurCandidature.textContent = erreur.message;
				erreurCandidature.style.display = "block";
			}
		});
	}
}