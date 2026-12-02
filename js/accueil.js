// Page d'accueil : accessible à tout le monde, connecté ou non
import {initNav, utilisateurConnecte} from "./commun.js";

initNav();

const utilisateur = utilisateurConnecte();
const bouton = document.querySelector(".bouton");

bouton.addEventListener("click", ()=>{
    if (!utilisateur || utilisateur.role === "btp") {
        window.location.href = "offres_dispo.html";
    } else {
        alert("Vous n'avez pas le bon rôle...");
        window.location.reload();
    }
})