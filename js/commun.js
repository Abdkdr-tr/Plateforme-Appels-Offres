// Fonctions utilisées sur toutes les pages : appeler le serveur, savoir qui est connecté, remplir la barre de navigation, protéger une page

// appelle le serveur avec le token de connexion (s'il y en a un)
async function appelServeur(chemin, methode = "GET", corps = null) {
	const options = {
		method: methode,
		headers: { "Content-Type": "application/json" },
	};

	const token = localStorage.getItem("token");
	if (token) {
		options.headers["Authorization"] = "Bearer " + token;
	}

	if (corps) {
		options.body = JSON.stringify(corps);
	}

	const reponse = await fetch(chemin, options);
	const donnees = await reponse.json();

	if (!reponse.ok) {
		throw new Error(donnees.erreur || "Une erreur est survenue.");
	}

	return donnees;
}

// Renvoie l'utilisateur connecté, ou null si personne n'est connecté.
// Ne redirige jamais => utile sur les pages publiques (accueil, offres)
function utilisateurConnecte() {
	const donnees = localStorage.getItem("utilisateur");
	return donnees ? JSON.parse(donnees) : null;
}

// à utiliser en haut des pages qui nécéssitent d'être connecté
// Redirige vers la connexion si personne n'est connecté.
function protegerPage() {
	const utilisateur = utilisateurConnecte();
	if (!utilisateur) {
		window.location.href = "connexion.html";
	}
	return utilisateur;
}

// Remplit la barre de navigation, présente sur toutes les pages
// Affiche "Se connecter" ou "Se déconnecter" et les liens selon le rôle de l'utilisateur connecté
function initNav() {
	const utilisateur = utilisateurConnecte();

	const lienConnexion = document.getElementById("lien-connexion");
	const boutonDeconnexion = document.getElementById("nav-deconnexion");
	const lienCandidatures = document.getElementById("lien-candidatures");
	const lienOffres = document.getElementById("lien-offres");
	const lienMesOffres = document.getElementById("lien-mes-offres");
	const lienUtilisateurs = document.getElementById("lien-utilisateurs");

	if (utilisateur) {
		// Connecté => on cache "Se connecter", on montre "Se déconnecter"
		if (lienConnexion) lienConnexion.style.display = "none";
		if (boutonDeconnexion) boutonDeconnexion.style.display = "inline-block";

		if (lienCandidatures) {
			lienCandidatures.style.display = (utilisateur.role === "btp") ? "inline" : "none";
		}
		if (lienMesOffres) {
			lienMesOffres.style.display = (utilisateur.role === "architecte" || utilisateur.role === "entreprise") ? "inline" : "none";
		}
		if (lienUtilisateurs) {
			lienUtilisateurs.style.display = (utilisateur.role === "admin") ? "inline" : "none";
		}
		if (lienOffres) {
			lienOffres.style.display = (utilisateur.role === "btp") ? "inline" : "none";
		}
	} else {
		// Pas connecté => on montre "Se connecter", on cache tout le reste
		if (lienConnexion) lienConnexion.style.display = "inline";
		if (boutonDeconnexion) boutonDeconnexion.style.display = "none";
		if (lienCandidatures) lienCandidatures.style.display = "none";
		if (lienMesOffres) lienMesOffres.style.display = "none";
		if (lienUtilisateurs) lienUtilisateurs.style.display = "none";
		if (lienOffres) lienOffres.style.display = "inline";
	}

	if (boutonDeconnexion) {
		boutonDeconnexion.addEventListener("click", () => {
			localStorage.removeItem("token");
			localStorage.removeItem("utilisateur");
			window.location.href = "connexion.html";
		});
	}
}

export { appelServeur, utilisateurConnecte, protegerPage, initNav };