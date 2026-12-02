import { appelServeur, protegerPage, initNav } from "./commun.js";

protegerPage();
initNav();

async function afficherListe() {
	const candidatures = await appelServeur("/mes-candidatures");
	const liste = document.getElementById("liste");
	liste.innerHTML = "";

	if (candidatures.length === 0) {
		liste.innerHTML = "<p>Vous n'avez pas encore candidaté.</p>";
		return;
	}

	for (const c of candidatures) {
		const carte = document.createElement("div");
		carte.className = "carte";
		carte.innerHTML =
			"<h3>" + c.offre_titre + " <span class='badge'>" + c.status + "</span></h3>" +
			"<p>Prix : " + c.price + " € — Délai : " + c.delay + " jours</p>" +
			"<p>" + (c.message || "") + "</p>" +
			"<button class='bouton bouton-secondaire bouton-petit' data-action='modifier' data-id='" + c.id + "'>Modifier</button> " +
			"<button class='bouton bouton-danger bouton-petit' data-action='supprimer' data-id='" + c.id + "'>Supprimer</button>" +
			"<div class='champ' style='display:none; margin-top:10px;' id='edition-" + c.id + "'>" +
			"<label>Prix (€)</label><input type='number' id='prix-" + c.id + "' value='" + c.price + "'/>" +
			"<label>Délai (jours)</label><input type='number' id='delai-" + c.id + "' value='" + c.delay + "'/>" +
			"<label>Message</label><textarea id='message-" + c.id + "'>" + (c.message || "") + "</textarea>" +
			"<button class='bouton bouton-petit' data-action='enregistrer' data-id='" + c.id + "'>Enregistrer</button>" +
			"</div>";
		liste.appendChild(carte);
	}
}

document.getElementById("liste").addEventListener("click", async (evenement) => {
	if (evenement.target.tagName !== "BUTTON") return;

	const action = evenement.target.getAttribute("data-action");
	const id = evenement.target.getAttribute("data-id");

	if (action === "modifier") {
		document.getElementById("edition-" + id).style.display = "block";
	}

	if (action === "enregistrer") {
		await appelServeur("/candidatures/" + id, "PUT", {
			prix: document.getElementById("prix-" + id).value,
			delai: document.getElementById("delai-" + id).value,
			message: document.getElementById("message-" + id).value,
		});
		afficherListe();
	}

	if (action === "supprimer") {
		if (!confirm("Supprimer cette candidature ?")) return;
		await appelServeur("/candidatures/" + id, "DELETE");
		afficherListe();
	}
});

afficherListe();