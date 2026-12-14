// ======================================
// 1. RECUPERATION DES DONNEES
// ======================================

let memoireSecours = {
    produits: [],
    ventes: [],
    achats: [],
    categories: []
};

function storageDisponible() {
    try {
        let testCle = "__test_storage__";
        window.localStorage.setItem(testCle, "1");
        window.localStorage.removeItem(testCle);
        return true;
    } catch (e) {
        return false;
    }
}

const HAS_STORAGE = storageDisponible();

function chargerDonnees(cle) {
    try {
        if (!HAS_STORAGE) {
            return Array.isArray(memoireSecours[cle]) ? memoireSecours[cle] : [];
        }
        let brut = window.localStorage.getItem(cle);
        if (!brut) return [];
        let donnees = JSON.parse(brut);
        return Array.isArray(donnees) ? donnees : [];
    } catch (erreur) {
        return Array.isArray(memoireSecours[cle]) ? memoireSecours[cle] : [];
    }
}

function sauvegarder(cle, donnees) {
    memoireSecours[cle] = donnees;
    if (!HAS_STORAGE) return;
    try {
        window.localStorage.setItem(cle, JSON.stringify(donnees));
    } catch (erreur) {
        console.warn("Impossible d'écrire dans localStorage :", erreur);
    }
}

let produits = chargerDonnees("produits");
let ventes = chargerDonnees("ventes");
let achats = chargerDonnees("achats");
let categories = chargerDonnees("categories");

let compteurId = 0;
function genererId() {
    compteurId += 1;
    return Date.now() + "_" + compteurId;
}


// ======================================
// 2. RECUPERATION DES ELEMENTS HTML
// ======================================

// Catalogue
let formulaireProduit = document.querySelector("#formulaire-produit");
let reference = document.querySelector("#reference");
let nomProduit = document.querySelector("#nom-produit");
let categorieProduit = document.querySelector("#categorie-produit");
let uniteProduit = document.querySelector("#unite-produit");
let prixAchatProduit = document.querySelector("#prix-achat-produit");
let prixVenteProduit = document.querySelector("#prix-vente-produit");
let stockInitial = document.querySelector("#stock-initial");
let seuilAlerte = document.querySelector("#seuil-alerte");
let listeProduits = document.querySelector("#liste-produits");

// Ventes
let formulaireVente = document.querySelector("#formulaire-vente");
let produitVente = document.querySelector("#produit-vente");
let quantiteVente = document.querySelector("#quantite-vente");
let prixVente = document.querySelector("#prix-vente");
let modePaiement = document.querySelector("#mode-paiement");
let clientVente = document.querySelector("#client-vente");
let historiqueVentes = document.querySelector("#historique-ventes");

// Achats
let formulaireAchat = document.querySelector("#formulaire-achat");
let produitAchat = document.querySelector("#produit-achat");
let quantiteAchat = document.querySelector("#quantite-achat");
let prixAchat = document.querySelector("#prix-achat");
let fournisseur = document.querySelector("#fournisseur");
let historiqueAchats = document.querySelector("#historique-achats");

// Stock
let listeStock = document.querySelector("#liste-stock");

// Catégories
let formulaireCategorie = document.querySelector("#formulaire-categorie");
let nomCategorie = document.querySelector("#nom-categorie");
let listeCategories = document.querySelector("#liste-categories");

// Tableau de bord
let ventesJour = document.querySelector("#ventes-jour");
let ventesMois = document.querySelector("#ventes-mois");
let benefices = document.querySelector("#benefices");
let valeurStock = document.querySelector("#valeur-stock");

// Modification
let venteEnModification = null;
let achatEnModification = null;


// ======================================
// 3. FONCTIONS UTILITAIRES
// ======================================

function formaterNombre(nombre) {
    let valeur = Number(nombre);
    if (!Number.isFinite(valeur)) valeur = 0;
    return valeur.toLocaleString("fr-FR") + " FCFA";
}

function dateLocale(date) {
    let d = new Date(date);
    if (Number.isNaN(d.getTime())) {
        d = new Date();
    }

    let annee = d.getFullYear();
    let mois = String(d.getMonth() + 1).padStart(2, "0");
    let jour = String(d.getDate()).padStart(2, "0");

    return annee + "-" + mois + "-" + jour;
}

function formaterDateAffichage(date) {
    let d = new Date(date);
    if (Number.isNaN(d.getTime())) {
        return new Date().toLocaleDateString("fr-FR");
    }
    return d.toLocaleDateString("fr-FR");
}

function stockActuel(produit) {
    let totalAchats = achats.reduce(function(total, element) {
        return total + (String(element.produitId) === String(produit.id) ? Number(element.quantite || 0) : 0);
    }, 0);

    let totalVentes = ventes.reduce(function(total, element) {
        return total + (String(element.produitId) === String(produit.id) ? Number(element.quantite || 0) : 0);
    }, 0);

    return Number(produit.stockInitial || 0) + totalAchats - totalVentes;
}

function echapper(texte) {
    return String(texte == null ? "" : texte).replace(/[&<>"']/g, function(caractere) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[caractere];
    });
}


// ======================================
// 4. AFFICHER LE CATALOGUE
// ======================================

function afficherProduits() {
    if (!listeProduits) return;

    listeProduits.innerHTML = "";

    produits.forEach(function(element) {
        let ligne = document.createElement("tr");

        let marge = Number(element.prixVente || 0) - Number(element.prixAchat || 0);

        ligne.innerHTML = `
            <td>${echapper(element.reference)}</td>
            <td>${echapper(element.nom)}</td>
            <td>${echapper(element.categorie)}</td>
            <td>${echapper(element.unite)}</td>
            <td>${formaterNombre(element.prixAchat)}</td>
            <td>${formaterNombre(element.prixVente)}</td>
            <td>${formaterNombre(marge)}</td>
            <td><button type="button" class="supprimer-produit">Supprimer</button></td>
        `;

        let boutonSupprimer = ligne.querySelector(".supprimer-produit");
        if (boutonSupprimer) {
            boutonSupprimer.addEventListener("click", function() {
                let mouvementExiste = ventes.some(function(v) {
                    return String(v.produitId) === String(element.id);
                }) || achats.some(function(a) {
                    return String(a.produitId) === String(element.id);
                });

                if (mouvementExiste) {
                    alert("Impossible de supprimer ce produit : il possède déjà des achats ou des ventes.");
                    return;
                }

                if (confirm("Voulez-vous supprimer ce produit ?")) {
                    produits = produits.filter(function(p) {
                        return String(p.id) !== String(element.id);
                    });

                    sauvegarder("produits", produits);
                    actualiserTout();
                }
            });
        }

        listeProduits.appendChild(ligne);
    });
}


// ======================================
// 5. AJOUTER UN PRODUIT
// ======================================

if (formulaireProduit) {
    formulaireProduit.addEventListener("submit", function(event) {
        event.preventDefault();

        if (
            !reference || !nomProduit || !categorieProduit || !uniteProduit ||
            !prixAchatProduit || !prixVenteProduit || !stockInitial || !seuilAlerte
        ) {
            return;
        }

        if (
            reference.value.trim() === "" ||
            nomProduit.value.trim() === "" ||
            categorieProduit.value.trim() === "" ||
            uniteProduit.value.trim() === "" ||
            prixAchatProduit.value.trim() === "" ||
            prixVenteProduit.value.trim() === "" ||
            stockInitial.value.trim() === "" ||
            seuilAlerte.value.trim() === ""
        ) {
            alert("Veuillez remplir tous les champs.");
            return;
        }

        let achat = Number(prixAchatProduit.value);
        let vente = Number(prixVenteProduit.value);
        let stock = Number(stockInitial.value);
        let seuil = Number(seuilAlerte.value);

        if (
            !Number.isFinite(achat) ||
            !Number.isFinite(vente) ||
            !Number.isFinite(stock) ||
            !Number.isFinite(seuil) ||
            achat < 0 || vente < 0 || stock < 0 || seuil < 0
        ) {
            alert("Veuillez saisir des nombres valides et positifs.");
            return;
        }

        let existe = produits.some(function(element) {
            return String(element.reference).toLowerCase() === reference.value.trim().toLowerCase();
        });

        if (existe) {
            alert("Cette référence existe déjà.");
            return;
        }

        let nouveauProduit = {
            id: genererId(),
            reference: reference.value.trim(),
            nom: nomProduit.value.trim(),
            categorie: categorieProduit.value.trim(),
            unite: uniteProduit.value.trim(),
            prixAchat: achat,
            prixVente: vente,
            stockInitial: stock,
            seuilAlerte: seuil
        };

        produits.push(nouveauProduit);

        sauvegarder("produits", produits);
        formulaireProduit.reset();
        actualiserTout();

        alert("Produit enregistré avec succès !");
    });
}


// ======================================
// 6. REMPLIR LES LISTES DE PRODUITS
// ======================================

function remplirListesProduits() {
    if (produitVente) {
        produitVente.innerHTML = '<option value="">Choisir un produit</option>';
    }
    if (produitAchat) {
        produitAchat.innerHTML = '<option value="">Choisir un produit</option>';
    }

    produits.forEach(function(element) {
        if (produitVente) {
            let optionVente = document.createElement("option");
            optionVente.value = String(element.id);
            optionVente.textContent = element.nom;
            produitVente.appendChild(optionVente);
        }

        if (produitAchat) {
            let optionAchat = document.createElement("option");
            optionAchat.value = String(element.id);
            optionAchat.textContent = element.nom;
            produitAchat.appendChild(optionAchat);
        }
    });
}


// ======================================
// 7. SELECTIONNER UN PRODUIT POUR LA VENTE
// ======================================

if (produitVente && prixVente) {
    produitVente.addEventListener("change", function() {
        let produit = produits.find(function(element) {
            return String(element.id) === String(produitVente.value);
        });

        if (produit) {
            prixVente.value = produit.prixVente;
        } else {
            prixVente.value = "";
        }
    });
}


// ======================================
// 8. ENREGISTRER OU MODIFIER UNE VENTE
// ======================================

if (formulaireVente) {
    formulaireVente.addEventListener("submit", function(event) {
        event.preventDefault();

        if (!produitVente || !quantiteVente || !prixVente || !modePaiement || !clientVente) {
            return;
        }

        let produit = produits.find(function(element) {
            return String(element.id) === String(produitVente.value);
        });

        let quantite = Number(quantiteVente.value);
        let prix = Number(prixVente.value);

        if (!produit || quantiteVente.value.trim() === "" ||
            prixVente.value.trim() === "" || !modePaiement.value ||
            clientVente.value.trim() === "") {
            alert("Veuillez remplir tous les champs de la vente.");
            return;
        }

        if (!Number.isFinite(quantite) || quantite <= 0 ||
            !Number.isFinite(prix) || prix < 0) {
            alert("Vérifiez la quantité et le prix.");
            return;
        }

        let ancienneVente = ventes.find(function(element) {
            return String(element.id) === String(venteEnModification);
        });

        let stockDisponible = stockActuel(produit);

        if (ancienneVente && String(ancienneVente.produitId) === String(produit.id)) {
            stockDisponible += Number(ancienneVente.quantite || 0);
        }

        if (quantite > stockDisponible) {
            alert("Stock insuffisant ! Stock disponible : " + stockDisponible);
            return;
        }

        let estNouvelleVente = (venteEnModification === null);

        let nouvelleVente = {
            id: venteEnModification !== null ? venteEnModification : genererId(),
            produitId: produit.id,
            nomProduit: produit.nom,
            date: ancienneVente ? ancienneVente.date : new Date().toISOString(),
            quantite: quantite,
            prix: prix,
            paiement: modePaiement.value,
            client: clientVente.value.trim()
        };

        if (venteEnModification !== null) {
            ventes = ventes.map(function(element) {
                return String(element.id) === String(venteEnModification) ? nouvelleVente : element;
            });
            venteEnModification = null;
        } else {
            ventes.push(nouvelleVente);
        }

        sauvegarder("ventes", ventes);

        formulaireVente.reset();
        actualiserTout();

        if (estNouvelleVente) {
            if (confirm("Vente enregistrée ! Voulez-vous générer le ticket maintenant ?")) {
                genererTicketVente(nouvelleVente);
            }
        } else {
            alert("Vente modifiée avec succès !");
        }
    });
}


// ======================================
// 9. AFFICHER LES VENTES & GENERER TICKET
// ======================================

function obtenirNomEntrepriseTicket(vente) {
    let champEntreprise = document.querySelector("#nom-entreprise");
    if (champEntreprise && champEntreprise.value && champEntreprise.value.trim() !== "") {
        return champEntreprise.value.trim();
    }

    let clesSession = ["cabas_gs_session_30j_v1", "session_abonnement"];
    for (let i = 0; i < clesSession.length; i++) {
        try {
            let brut = window.localStorage ? window.localStorage.getItem(clesSession[i]) : null;
            if (brut) {
                let data = JSON.parse(brut);
                if (data && data.entreprise && String(data.entreprise).trim() !== "") {
                    return String(data.entreprise).trim();
                }
            }
        } catch (e) {}
    }

    if (vente && vente.entreprise && String(vente.entreprise).trim() !== "") {
        return String(vente.entreprise).trim();
    }

    return "REÇU DE VENTE";
}

function construireHtmlTicket(vente, nomEntreprise) {
    let total = Number(vente.quantite || 0) * Number(vente.prix || 0);
    let dateTexte = formaterDateAffichage(vente.date);
    let refTicket = String(vente.id).slice(-6);

    return `
        <div style="font-family:monospace,sans-serif; font-size:13px; color:#111;">
            <div style="text-align:center;">
                <p style="font-size:16px; font-weight:bold; margin:0 0 4px 0;">${echapper(nomEntreprise)}</p>
                <p style="font-size:11px; color:#444; margin:0 0 8px 0;">Reçu de vente</p>
            </div>
            <hr style="border:none; border-top:1px dashed #000; margin:8px 0;">
            <div style="display:flex; justify-content:space-between; margin:4px 0;"><span>Ticket :</span><strong>#${echapper(refTicket)}</strong></div>
            <div style="display:flex; justify-content:space-between; margin:4px 0;"><span>Date :</span><span>${echapper(dateTexte)}</span></div>
            <div style="display:flex; justify-content:space-between; margin:4px 0;"><span>Client :</span><span>${echapper(vente.client)}</span></div>
            <div style="display:flex; justify-content:space-between; margin:4px 0;"><span>Paiement :</span><span>${echapper(vente.paiement)}</span></div>
            <hr style="border:none; border-top:1px dashed #000; margin:8px 0;">
            <div style="display:flex; justify-content:space-between; margin:4px 0;"><span>Produit :</span><strong>${echapper(vente.nomProduit)}</strong></div>
            <div style="display:flex; justify-content:space-between; margin:4px 0;"><span>Quantité :</span><span>${echapper(vente.quantite)}</span></div>
            <div style="display:flex; justify-content:space-between; margin:4px 0;"><span>Prix unit. :</span><span>${echapper(formaterNombre(vente.prix))}</span></div>
            <hr style="border:none; border-top:1px dashed #000; margin:8px 0;">
            <div style="display:flex; justify-content:space-between; font-size:15px; font-weight:bold; margin-top:6px;"><span>TOTAL :</span><span>${echapper(formaterNombre(total))}</span></div>
            <hr style="border:none; border-top:1px dashed #000; margin:8px 0;">
            <p style="text-align:center; font-size:11px; color:#444; margin:0;">Merci pour votre achat !</p>
        </div>
    `;
}

function telechargerRecuPNG(vente, nomEntreprise) {
    let total = Number(vente.quantite || 0) * Number(vente.prix || 0);
    let dateTexte = formaterDateAffichage(vente.date);
    let refTicket = String(vente.id).slice(-6);

    let canvas = document.createElement("canvas");
    let largeur = 420;
    let hauteur = 520;
    canvas.width = largeur;
    canvas.height = hauteur;

    let ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, largeur, hauteur);

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, largeur - 20, hauteur - 20);

    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";

    ctx.font = "bold 20px monospace";
    ctx.fillText(String(nomEntreprise).toUpperCase(), largeur / 2, 52);

    ctx.font = "14px monospace";
    ctx.fillStyle = "#475569";
    ctx.fillText("REÇU DE VENTE", largeur / 2, 76);

    function lignePointillee(y) {
        ctx.save();
        ctx.strokeStyle = "#64748b";
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(26, y);
        ctx.lineTo(largeur - 26, y);
        ctx.stroke();
        ctx.restore();
    }

    function ligneInfo(label, valeur, y, gras) {
        ctx.fillStyle = "#0f172a";
        ctx.font = (gras ? "bold " : "") + "15px monospace";
        ctx.textAlign = "left";
        ctx.fillText(label, 28, y);
        ctx.textAlign = "right";
        ctx.fillText(String(valeur), largeur - 28, y);
    }

    lignePointillee(98);

    ligneInfo("Ticket :", "#" + refTicket, 130, true);
    ligneInfo("Date :", dateTexte, 160, false);
    ligneInfo("Client :", vente.client || "-", 190, false);
    ligneInfo("Paiement :", vente.paiement || "-", 220, false);

    lignePointillee(244);

    ligneInfo("Produit :", vente.nomProduit || "-", 278, true);
    ligneInfo("Quantité :", vente.quantite, 308, false);
    ligneInfo("Prix unit. :", formaterNombre(vente.prix), 338, false);

    lignePointillee(364);

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "left";
    ctx.fillText("TOTAL :", 28, 402);
    ctx.textAlign = "right";
    ctx.fillText(formaterNombre(total), largeur - 28, 402);

    lignePointillee(428);

    ctx.textAlign = "center";
    ctx.font = "14px monospace";
    ctx.fillStyle = "#475569";
    ctx.fillText("Merci pour votre achat !", largeur / 2, 466);

    let lien = document.createElement("a");
    lien.download = "recu-" + refTicket + ".png";
    lien.href = canvas.toDataURL("image/png");
    document.body.appendChild(lien);
    lien.click();
    document.body.removeChild(lien);
}

function genererTicketVente(vente) {
    if (!vente) return;

    let nomEntreprise = obtenirNomEntrepriseTicket(vente);
    let refTicket = String(vente.id).slice(-6);
    let htmlRecu = construireHtmlTicket(vente, nomEntreprise);

    let ancienOverlay = document.querySelector("#apercu-ticket-auto");
    if (ancienOverlay) ancienOverlay.remove();

    let overlay = document.createElement("div");
    overlay.id = "apercu-ticket-auto";
    overlay.style.cssText = "position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:999999; display:flex; align-items:center; justify-content:center; padding:16px;";

    let boite = document.createElement("div");
    boite.style.cssText = "background:#fff; color:#111; width:100%; max-width:360px; padding:16px; border-radius:8px; box-shadow:0 10px 30px rgba(0,0,0,0.35);";

    let zoneRecu = document.createElement("div");
    zoneRecu.innerHTML = htmlRecu;

    let barreBoutons = document.createElement("div");
    barreBoutons.style.cssText = "display:flex; gap:6px; margin-top:14px;";

    let btnTelecharger = document.createElement("button");
    btnTelecharger.type = "button";
    btnTelecharger.textContent = "Télécharger";
    btnTelecharger.style.cssText = "flex:1; padding:10px 6px; cursor:pointer; font-weight:bold; background:#16a34a; color:#fff; border:none; border-radius:6px;";

    let btnImprimer = document.createElement("button");
    btnImprimer.type = "button";
    btnImprimer.textContent = "Imprimer";
    btnImprimer.style.cssText = "flex:1; padding:10px 6px; cursor:pointer; font-weight:bold;";

    let btnFermer = document.createElement("button");
    btnFermer.type = "button";
    btnFermer.textContent = "Fermer";
    btnFermer.style.cssText = "flex:1; padding:10px 6px; cursor:pointer;";

    btnTelecharger.addEventListener("click", function() {
        telechargerRecuPNG(vente, nomEntreprise);
    });

    btnFermer.addEventListener("click", function() {
        overlay.remove();
    });

    btnImprimer.addEventListener("click", function() {
        let fenetre = window.open("", "_blank", "width=380,height=600");
        if (fenetre) {
            fenetre.document.write(`
                <!DOCTYPE html>
                <html lang="fr">
                <head><meta charset="UTF-8"><title>Reçu #${echapper(refTicket)}</title></head>
                <body style="width:280px; margin:12px auto;">${htmlRecu}</body>
                </html>
            `);
            fenetre.document.close();
            fenetre.focus();
            fenetre.print();
        } else {
            alert("Autorisez les pop-ups pour lancer l'impression.");
        }
    });

    barreBoutons.appendChild(btnTelecharger);
    barreBoutons.appendChild(btnImprimer);
    barreBoutons.appendChild(btnFermer);
    boite.appendChild(zoneRecu);
    boite.appendChild(barreBoutons);
    overlay.appendChild(boite);
    document.body.appendChild(overlay);
}

function afficherVentes() {
    if (!historiqueVentes) return;

    historiqueVentes.innerHTML = "";

    ventes.forEach(function(element) {
        let produit = produits.find(function(p) {
            return String(p.id) === String(element.produitId);
        });

        let cout = produit ? Number(produit.prixAchat || 0) : 0;
        let total = Number(element.quantite || 0) * Number(element.prix || 0);
        let marge = (Number(element.prix || 0) - cout) * Number(element.quantite || 0);

        let ligne = document.createElement("tr");

        ligne.innerHTML = `
            <td>${echapper(formaterDateAffichage(element.date))}</td>
            <td>${echapper(element.nomProduit)}</td>
            <td>${echapper(element.quantite)}</td>
            <td>${formaterNombre(element.prix)}</td>
            <td>${formaterNombre(total)}</td>
            <td>${formaterNombre(marge)}</td>
            <td>${echapper(element.paiement)}</td>
            <td>${echapper(element.client)}</td>
            <td>
                <button type="button" class="modifier-vente">Modifier</button>
                <button type="button" class="ticket-vente">Ticket</button>
            </td>
        `;

        let boutonModifier = ligne.querySelector(".modifier-vente");
        if (boutonModifier) {
            boutonModifier.addEventListener("click", function() {
                venteEnModification = element.id;

                if (produitVente) produitVente.value = String(element.produitId);
                if (quantiteVente) quantiteVente.value = element.quantite;
                if (prixVente) prixVente.value = element.prix;
                if (modePaiement) modePaiement.value = element.paiement;
                if (clientVente) clientVente.value = element.client;

                alert("Modifiez les champs du formulaire de vente, puis cliquez sur Enregistrer.");
            });
        }

        let boutonTicket = ligne.querySelector(".ticket-vente");
        if (boutonTicket) {
            boutonTicket.addEventListener("click", function() {
                genererTicketVente(element);
            });
        }

        historiqueVentes.appendChild(ligne);
    });
}


// ======================================
// 10. ENREGISTRER OU MODIFIER UN ACHAT
// ======================================

if (produitAchat && prixAchat) {
    produitAchat.addEventListener("change", function() {
        let produit = produits.find(function(element) {
            return String(element.id) === String(produitAchat.value);
        });

        if (produit) {
            prixAchat.value = produit.prixAchat;
        } else {
            prixAchat.value = "";
        }
    });
}

if (formulaireAchat) {
    formulaireAchat.addEventListener("submit", function(event) {
        event.preventDefault();

        if (!produitAchat || !quantiteAchat || !prixAchat || !fournisseur) {
            return;
        }

        let produit = produits.find(function(element) {
            return String(element.id) === String(produitAchat.value);
        });

        let quantite = Number(quantiteAchat.value);
        let prix = Number(prixAchat.value);

        if (
            !produit ||
            quantiteAchat.value.trim() === "" ||
            prixAchat.value.trim() === "" ||
            fournisseur.value.trim() === ""
        ) {
            alert("Veuillez remplir tous les champs de l'achat.");
            return;
        }

        if (!Number.isFinite(quantite) || quantite <= 0 || !Number.isFinite(prix) || prix < 0) {
            alert("Vérifiez la quantité et le prix d'achat.");
            return;
        }

        let ancienAchat = achats.find(function(element) {
            return String(element.id) === String(achatEnModification);
        });

        let estNouvelAchat = (achatEnModification === null);

        let nouvelAchat = {
            id: achatEnModification !== null ? achatEnModification : genererId(),
            produitId: produit.id,
            nomProduit: produit.nom,
            date: ancienAchat ? ancienAchat.date : new Date().toISOString(),
            quantite: quantite,
            prix: prix,
            fournisseur: fournisseur.value.trim()
        };

        if (achatEnModification !== null) {
            achats = achats.map(function(element) {
                return String(element.id) === String(achatEnModification) ? nouvelAchat : element;
            });
            achatEnModification = null;
        } else {
            achats.push(nouvelAchat);
        }

        sauvegarder("achats", achats);
        formulaireAchat.reset();
        actualiserTout();

        alert(estNouvelAchat ? "Achat enregistré avec succès !" : "Achat modifié avec succès !");
    });
}


// ======================================
// 11. AFFICHER LES ACHATS
// ======================================

function afficherAchats() {
    if (!historiqueAchats) return;

    historiqueAchats.innerHTML = "";

    achats.forEach(function(element) {
        let produit = produits.find(function(p) {
            return String(p.id) === String(element.produitId);
        });

        let ligne = document.createElement("tr");

        ligne.innerHTML = `
            <td>${echapper(formaterDateAffichage(element.date))}</td>
            <td>${echapper(element.nomProduit)}</td>
            <td>${produit ? echapper(produit.categorie) : ""}</td>
            <td>${echapper(element.quantite)}</td>
            <td>${produit ? echapper(produit.unite) : ""}</td>
            <td>${formaterNombre(element.prix)}</td>
            <td>${formaterNombre(Number(element.quantite || 0) * Number(element.prix || 0))}</td>
            <td>${echapper(element.fournisseur)}</td>
            <td><button type="button" class="modifier-achat">Modifier</button></td>
        `;

        let boutonModifier = ligne.querySelector(".modifier-achat");
        if (boutonModifier) {
            boutonModifier.addEventListener("click", function() {
                achatEnModification = element.id;

                if (produitAchat) produitAchat.value = String(element.produitId);
                if (quantiteAchat) quantiteAchat.value = element.quantite;
                if (prixAchat) prixAchat.value = element.prix;
                if (fournisseur) fournisseur.value = element.fournisseur;

                alert("Modifiez les champs du formulaire d'achat, puis cliquez sur Enregistrer.");
            });
        }

        historiqueAchats.appendChild(ligne);
    });
}


// ======================================
// 12. AFFICHER LE STOCK
// ======================================

function afficherStock() {
    if (!listeStock) return;

    listeStock.innerHTML = "";

    produits.forEach(function(element) {
        let totalAchats = achats.reduce(function(total, achat) {
            return total + (String(achat.produitId) === String(element.id) ? Number(achat.quantite || 0) : 0);
        }, 0);

        let totalVentes = ventes.reduce(function(total, vente) {
            return total + (String(vente.produitId) === String(element.id) ? Number(vente.quantite || 0) : 0);
        }, 0);

        let stock = stockActuel(element);
        let statut = "Disponible";

        if (stock <= 0) {
            statut = "Rupture";
        } else if (stock <= Number(element.seuilAlerte || 0)) {
            statut = "Stock faible";
        }

        let ligne = document.createElement("tr");

        ligne.innerHTML = `
            <td>${echapper(element.nom)}</td>
            <td>${echapper(element.categorie)}</td>
            <td>${echapper(element.unite)}</td>
            <td>${echapper(element.stockInitial)}</td>
            <td>${totalAchats}</td>
            <td>${totalVentes}</td>
            <td>${stock}</td>
            <td>${echapper(element.seuilAlerte)}</td>
            <td>${echapper(statut)}</td>
            <td>${formaterNombre(stock * Number(element.prixAchat || 0))}</td>
        `;

        listeStock.appendChild(ligne);
    });
}


// ======================================
// 13. TABLEAU DE BORD
// ======================================

function actualiserTableauBord() {
    let aujourdHui = dateLocale(new Date());
    let moisActuel = aujourdHui.slice(0, 7);

    let totalJour = 0;
    let totalMois = 0;
    let beneficeMois = 0;
    let totalStock = 0;

    ventes.forEach(function(element) {
        let dateVente = dateLocale(element.date);
        let total = Number(element.quantite || 0) * Number(element.prix || 0);

        let produit = produits.find(function(p) {
            return String(p.id) === String(element.produitId);
        });

        let marge = produit
            ? (Number(element.prix || 0) - Number(produit.prixAchat || 0)) * Number(element.quantite || 0)
            : 0;

        if (dateVente === aujourdHui) {
            totalJour += total;
        }

        if (dateVente.slice(0, 7) === moisActuel) {
            totalMois += total;
            beneficeMois += marge;
        }
    });

    produits.forEach(function(element) {
        totalStock += stockActuel(element) * Number(element.prixAchat || 0);
    });

    if (ventesJour) ventesJour.textContent = formaterNombre(totalJour);
    if (ventesMois) ventesMois.textContent = formaterNombre(totalMois);
    if (benefices) benefices.textContent = formaterNombre(beneficeMois);
    if (valeurStock) valeurStock.textContent = formaterNombre(totalStock);
}


// ======================================
// 14. GESTION DES CATEGORIES
// ======================================

function afficherCategories() {
    if (!listeCategories) return;

    listeCategories.innerHTML = "";

    categories.forEach(function(element) {
        let li = document.createElement("li");
        li.textContent = element;
        listeCategories.appendChild(li);
    });
}

if (formulaireCategorie) {
    formulaireCategorie.addEventListener("submit", function(event) {
        event.preventDefault();

        if (!nomCategorie) return;

        let nom = nomCategorie.value.trim();

        if (nom === "") {
            alert("Saisissez une catégorie.");
            return;
        }

        let existe = categories.some(function(element) {
            return String(element).toLowerCase() === nom.toLowerCase();
        });

        if (existe) {
            alert("Cette catégorie existe déjà.");
            return;
        }

        categories.push(nom);
        sauvegarder("categories", categories);

        formulaireCategorie.reset();
        afficherCategories();

        alert("Catégorie ajoutée !");
    });
}


// ======================================
// 15. ACTUALISER TOUT LE SITE
// ======================================

function actualiserTout() {
    afficherProduits();
    remplirListesProduits();
    afficherVentes();
    afficherAchats();
    afficherStock();
    actualiserTableauBord();
    afficherCategories();
}


// ======================================
// 16. LANCEMENT DU SITE
// ======================================

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", actualiserTout);
} else {
    actualiserTout();
}


// ======================================
// 17. EXPORTER LE TABLEAU DE BORD
// ======================================

const boutonExport = document.querySelector("#exporter-dashboard");

if (boutonExport) {
    boutonExport.addEventListener("click", function() {
        try {
            let contenu = [
                "TABLEAU DE BORD GESTION PRO",
                "",
                "Ventes du jour : " + (ventesJour ? ventesJour.textContent : "0 FCFA"),
                "Ventes du mois : " + (ventesMois ? ventesMois.textContent : "0 FCFA"),
                "Bénéfices du mois : " + (benefices ? benefices.textContent : "0 FCFA"),
                "Valeur du stock : " + (valeurStock ? valeurStock.textContent : "0 FCFA"),
                "",
                "Date : " + formaterDateAffichage(new Date())
            ].join("\n");

            let fichier = new Blob([contenu], {
                type: "text/plain;charset=utf-8"
            });

            let lien = document.createElement("a");
            let url = URL.createObjectURL(fichier);

            lien.href = url;
            lien.download = "tableau-de-bord.txt";
            document.body.appendChild(lien);
            lien.click();
            document.body.removeChild(lien);

            setTimeout(function() {
                URL.revokeObjectURL(url);
            }, 100);
        } catch (erreur) {
            alert("Impossible d'exporter le fichier dans ce navigateur.");
        }
    });
}
```[cite: 3]
