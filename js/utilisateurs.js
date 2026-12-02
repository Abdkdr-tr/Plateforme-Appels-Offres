import { appelServeur, protegerPage, initNav } from "./commun.js";

protegerPage();
initNav();

async function afficherListe() {
	const utilisateurs = await appelServeur("/utilisateurs");
	const corps = document.getElementById("corps-tableau");
	corps.innerHTML = "";

	for (const u of utilisateurs) {
		const ligne = document.createElement("tr");
		// On remplace id par data-champ car id doit être unique mais on le fait pour chaque utilisateur...
		ligne.innerHTML =
			"<td><input data-champ='nom' data-id='" + u.id + "' value='" + (u.lastname) + "' style='width:100px;'/></td>" +
			"<td><input data-champ='prenom' data-id='" + u.id + "' value='" + (u.firstname) + "' style='width:100px;'/></td>" +
			"<td><input data-champ='email' data-id='" + u.id + "' value='" + (u.email) + "' style='width:100px;'/></td>" +
			"<td><input data-champ='mdp' data-id='" + u.id + "' value='' style='width:100px;'/></td>" +
			"<td>" +
			"<select data-champ='role' data-id='" + u.id + "'>" +
			["btp", "architecte", "entreprise", "admin"].map((r) =>
				"<option value='" + r + "'" + (r === u.role ? " selected" : "") + ">" + r + "</option>"
			).join("") +
			"</select>" +
			"</td>" +
			"<td><input data-champ='entreprise' data-id='" + u.id + "' value='" + (u.company) + "' style='width:100px;'/></td>" +
			"<td>" +
			"<button class='bouton bouton-petit' data-action='enregistrer' data-id='" + u.id + "'>Enregistrer</button> " +
			"<button class='bouton bouton-danger bouton-petit' data-action='supprimer' data-id='" + u.id + "'>Supprimer</button>" +
			"</td>";
		corps.appendChild(ligne);
	}
}

document.getElementById("corps-tableau").addEventListener("click", async (evenement) => {
	if (evenement.target.tagName !== "BUTTON") return;

	const id = evenement.target.getAttribute("data-id");
	const action = evenement.target.getAttribute("data-action");

	if (action === "supprimer") {
		if (!confirm("Supprimer cet utilisateur ?")) return;
		await appelServeur("/utilisateurs/" + id, "DELETE");
		afficherListe();
	}

	if (action === "enregistrer") {
		const ligne = evenement.target.closest("tr");
		let pas_rempli = 0;

		let entreprise = "";
		let nom = "";
		let prenom = "";
		let email = "";

		const role = ligne.querySelector("[data-champ='role']").value;
		const mdp = ligne.querySelector("[data-champ='mdp']").value

		if (ligne.querySelector("[data-champ='entreprise']").value !== "") {
			entreprise += ligne.querySelector("[data-champ='entreprise']").value;
		} else {
			pas_rempli += 1;
		}

		if (ligne.querySelector("[data-champ='nom']").value !== "") {
			nom += ligne.querySelector("[data-champ='nom']").value
		} else {
			pas_rempli += 1;
		}

		if (ligne.querySelector("[data-champ='prenom']").value !== "") {
			prenom += ligne.querySelector("[data-champ='prenom']").value
		} else {
			pas_rempli += 1;
		}

		if (ligne.querySelector("[data-champ='email']").value !== "") {
			email += ligne.querySelector("[data-champ='email']").value
		} else {
			pas_rempli += 1;
		}

		
		if (pas_rempli > 0) {
			alert("Vous ne pouvez pas remplacer cette donnée par une valeur vide")
			window.location.reload();
		} else {
			await appelServeur("/utilisateurs/" + id, "PUT", { nom, prenom, email, mdp, role, entreprise });
			alert("Utilisateur mis à jour.");
			window.location.reload();
		}
	}
});

document.getElementById("form-utilisateur").addEventListener("submit", async (evenement) => {
	evenement.preventDefault();
	const erreur = document.getElementById("erreur");

	try {
		if (document.getElementById("mdp").value !== null) {
			await appelServeur("/utilisateurs", "POST", {
				nom: document.getElementById("nom").value,
				prenom: document.getElementById("prenom").value,
				email: document.getElementById("email").value,
				mdp: document.getElementById("mdp").value,
				role: document.getElementById("role").value,
				entreprise: document.getElementById("entreprise").value
			});
		} else {
			await appelServeur("/utilisateurs", "POST", {
				nom: document.getElementById("nom").value,
				prenom: document.getElementById("prenom").value,
				email: document.getElementById("email").value,
				role: document.getElementById("role").value,
				entreprise: document.getElementById("entreprise").value
			});
		}
		document.getElementById("form-utilisateur").reset();
		erreur.style.display = "none";
		afficherListe();
	} catch (erreurAttrapee) {
		erreur.textContent = erreurAttrapee.message;
		erreur.style.display = "block";
	}
});

afficherListe();