import { appelServeur, protegerPage, initNav } from "./commun.js";

const utilisateur = protegerPage();
initNav();

const parametres = new URLSearchParams(window.location.search);
const offreId = parametres.get("id");

const candidatures = await appelServeur("/comparaison/" + offreId);

if (candidatures.length === 0) {
	document.getElementById("aucun").style.display = "block";
} else {
	document.getElementById("tableau").style.display = "table";
	const corps = document.getElementById("corps-tableau");

	const all_del = document.createElement("button");
	all_del.className = "bouton bouton-danger bouton-petit";
	all_del.setAttribute("data-statut", "tout refusee");
	all_del.setAttribute("data-offre", offreId);
	all_del.textContent = "Tout refuser";
	corps.appendChild(all_del);


	candidatures.forEach((c, index) => {
		const ligne = document.createElement("tr");
		if (index === 0) ligne.className = "ligne-gagnante";

		// Seul l'entreprise de l'offre peut décider de retenir ou de refuser le dossier d'un btp
		ligne.innerHTML =
			"<td>" + (index + 1) + "</td>" +
			"<td>" + c.firstname + " " + c.lastname + (c.company ? " (" + c.company + ")" : "") + "</td>" +
			"<td>" + (c.message || "") + "</td>" +
			"<td>" + c.price + " €</td>" +
			"<td>" + c.delay + " jours</td>" +
			"<td><b>" + c.note + "/100</b></td>" +
			"<td><button class='bouton bouton-petit' data-id='" + c.id + "' data-offre='" + offreId + "' data-statut='retenue'>Retenir</button> " +
			"<button class='bouton bouton-danger bouton-petit' data-id='" + c.id + "' data-statut='refusee'>Refuser</button></td>";
		corps.appendChild(ligne);
	});

	corps.addEventListener("click", async (evenement) => {
		if (evenement.target.tagName !== "BUTTON") return;
		const id = evenement.target.getAttribute("data-id");
		const statut = evenement.target.getAttribute("data-statut");
		let offreId = evenement.target.getAttribute("data-offre");

		const action = evenement.target.getAttribute("data-statut");
		if (action === "retenue") {
			if (confirm("Voulez-vous retenir ce candidat ?")) {
				await appelServeur("/candidatures/" + id + "/statut", "PUT", {statut, offreId});
				alert("Candidat retenu !");
				window.location.href = "mes_offres.html";
			}
		} else if (action === "tout refusee") {
			if (confirm("Êtes-vous sûr de vouloir refuser tous les candidats ?")) {
				await appelServeur("/candidatures/" + id + "/statut", "PUT", {statut, offreId});
				window.location.reload();
			}
		} else if (action === "refusee") {
			await appelServeur("/candidatures/" + id + "/statut", "PUT", {statut, offreId});
			window.location.reload();
		}
	});
	
}