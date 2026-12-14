(function () {
    "use strict";

    var API_URL = "https://script.google.com/macros/s/AKfycbz5z2c3Fl5hkR3ogqy3sxpBuCO_SXQ3oCZsrLVS4dIqcvMlhEro2lbXAef_wabjDAdu/exec";
    var DUREE_INSCRIPTION_MS = 20 * 24 * 60 * 60 * 1000; // 20 jours à l'inscription
    var CLE_SESSION = "cabas_gs_session_20j_v1";
    var memoireSession = null;

    function nettoyerTexte(val) {
        if (typeof val !== "string") return "";
        return val.replace(/^\s+|\s+$/g, "");
    }

    function ecrireCookie(nom, valeur, jours) {
        try {
            var d = new Date();
            d.setTime(d.getTime() + jours * 24 * 60 * 60 * 1000);
            document.cookie = nom + "=" + encodeURIComponent(valeur) + "; expires=" + d.toUTCString() + "; path=/; SameSite=Lax";
        } catch (e) {}
    }

    function lireCookie(nom) {
        try {
            var nomEQ = nom + "=";
            var parts = document.cookie.split(";");
            for (var i = 0; i < parts.length; i++) {
                var c = parts[i].replace(/^\s+|\s+$/g, "");
                if (c.indexOf(nomEQ) === 0) {
                    return decodeURIComponent(c.substring(nomEQ.length));
                }
            }
        } catch (e) {}
        return null;
    }

    function supprimerCookie(nom) {
        try {
            document.cookie = nom + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax";
        } catch (e) {}
    }

    function sauvegarderSession(code, entreprise, responsable, email, telephone, expirationServeur) {
        var debut = Date.now();
        var expirationCalculee = expirationServeur || new Date(debut + DUREE_INSCRIPTION_MS).toISOString().slice(0, 10);

        var payload = JSON.stringify({
            code: code || "INSCRIT_20J",
            entreprise: nettoyerTexte(entreprise),
            responsable: nettoyerTexte(responsable),
            email: nettoyerTexte(email),
            telephone: nettoyerTexte(telephone),
            typeCycle: "inscription",
            dureeMs: DUREE_INSCRIPTION_MS,
            expirationServeur: expirationCalculee,
            debutCycle: debut
        });

        memoireSession = payload;

        try {
            if (window.localStorage) {
                window.localStorage.setItem(CLE_SESSION, payload);
            }
        } catch (e) {}

        ecrireCookie(CLE_SESSION, payload, 25);
    }

    function lireSession() {
        var brut = null;
        try {
            if (window.localStorage) {
                brut = window.localStorage.getItem(CLE_SESSION);
            }
        } catch (e) {}

        if (!brut) brut = lireCookie(CLE_SESSION);
        if (!brut) brut = memoireSession;
        if (!brut) return null;

        try {
            var obj = JSON.parse(brut);
            if (!obj || typeof obj.debutCycle !== "number" || !obj.entreprise) {
                return null;
            }
            return obj;
        } catch (e) {
            return null;
        }
    }

    function effacerSession() {
        memoireSession = null;
        try {
            if (window.localStorage) {
                window.localStorage.removeItem(CLE_SESSION);
            }
        } catch (e) {}
        supprimerCookie(CLE_SESSION);
    }

    function sessionValide() {
        var session = lireSession();
        if (!session) return false;

        var dureeAutorisee = (typeof session.dureeMs === "number" && session.dureeMs > 0)
            ? session.dureeMs
            : DUREE_INSCRIPTION_MS;

        var ecoule = Date.now() - session.debutCycle;
        if (ecoule < 0 || ecoule >= dureeAutorisee) {
            effacerSession();
            return false;
        }

        if (session.expirationServeur) {
            var fin = new Date(session.expirationServeur + "T23:59:59");
            if (!isNaN(fin.getTime()) && Date.now() > fin.getTime()) {
                effacerSession();
                return false;
            }
        }

        return true;
    }

    function envoyerInscriptionAuServeur(infos) {
        var params = new URLSearchParams({
            action: "inscription",
            entreprise: infos.entreprise,
            responsable: infos.responsable,
            email: infos.email,
            telephone: infos.telephone,
            _: Date.now()
        });

        var url = API_URL + (API_URL.indexOf("?") === -1 ? "?" : "&") + params.toString();

        return fetch(url, {
            method: "GET",
            cache: "no-store"
        }).then(function (reponse) {
            if (!reponse.ok) {
                throw new Error("Réponse réseau invalide");
            }
            return reponse.json();
        });
    }

    function retirerVerrou() {
        var el = document.getElementById("cabas-verrou-gs");
        if (el && el.parentNode) {
            el.parentNode.removeChild(el);
        }
        var conteneurInscription = document.querySelector(".inscription-container");
        if (conteneurInscription) {
            conteneurInscription.style.display = "none";
        }
        try {
            document.documentElement.style.overflow = "";
            if (document.body) document.body.style.overflow = "";
        } catch (e) {}
    }

    function creerChamp(labelTexte, type, placeholder, obligatoire) {
        var bloc = document.createElement("div");
        bloc.style.cssText = "text-align: left; margin-bottom: 12px;";

        var label = document.createElement("label");
        label.textContent = labelTexte;
        label.style.cssText = "display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 4px;";

        var input = document.createElement("input");
        input.type = type;
        input.placeholder = placeholder;
        input.required = !!obligatoire;
        input.style.cssText = [
            "width: 100%",
            "padding: 11px 12px",
            "font-size: 14px",
            "border: 1px solid #cbd5e1",
            "border-radius: 8px",
            "box-sizing: border-box"
        ].join(";");

        bloc.appendChild(label);
        bloc.appendChild(input);

        return { bloc: bloc, input: input };
    }

    function afficherInscription(texteMotif) {
        if (document.getElementById("cabas-verrou-gs")) return;

        try {
            document.documentElement.style.overflow = "hidden";
            if (document.body) document.body.style.overflow = "hidden";
        } catch (e) {}

        var overlay = document.createElement("div");
        overlay.id = "cabas-verrou-gs";
        overlay.style.cssText = [
            "position: fixed",
            "top: 0",
            "left: 0",
            "right: 0",
            "bottom: 0",
            "background: rgba(15, 23, 42, 0.92)",
            "z-index: 2147483647",
            "display: flex",
            "align-items: center",
            "justify-content: center",
            "padding: 16px",
            "box-sizing: border-box",
            "font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif"
        ].join(";");

        var carte = document.createElement("div");
        carte.style.cssText = [
            "background: #ffffff",
            "color: #0f172a",
            "width: 100%",
            "max-width: 430px",
            "padding: 26px 24px",
            "border-radius: 12px",
            "box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35)",
            "text-align: center",
            "box-sizing: border-box",
            "max-height: 92vh",
            "overflow-y: auto"
        ].join(";");

        var titre = document.createElement("h2");
        titre.textContent = "Inscription - GESTION PRO";
        titre.style.cssText = "margin: 0 0 8px 0; font-size: 21px; color: #16a34a;";

        var desc = document.createElement("p");
        desc.textContent = texteMotif || "Inscrivez-vous pour activer votre accès de 20 jours avant d'utiliser l'application.";
        desc.style.cssText = "margin: 0 0 18px 0; font-size: 14px; line-height: 1.45; color: #475569;";

        var form = document.createElement("form");

        var champEntreprise = creerChamp("Nom de l'entreprise", "text", "Ex. ETS CABASSE", true);
        var champResponsable = creerChamp("Nom du responsable", "text", "Votre nom complet", true);
        var champEmail = creerChamp("Adresse e-mail", "email", "exemple@domaine.com", true);
        var champTelephone = creerChamp("Numéro de téléphone", "tel", "Ex. +229 01 ...", true);

        var bouton = document.createElement("button");
        bouton.type = "submit";
        bouton.textContent = "Démarrer mon accès (20 jours)";
        bouton.style.cssText = [
            "width: 100%",
            "padding: 13px 16px",
            "margin-top: 6px",
            "font-size: 15px",
            "font-weight: 600",
            "color: #ffffff",
            "background: #16a34a",
            "border: none",
            "border-radius: 8px",
            "cursor: pointer"
        ].join(";");

        var msg = document.createElement("p");
        msg.style.cssText = "margin: 14px 0 0 0; font-size: 14px; min-height: 20px; color: #dc2626;";

        form.appendChild(champEntreprise.bloc);
        form.appendChild(champResponsable.bloc);
        form.appendChild(champEmail.bloc);
        form.appendChild(champTelephone.bloc);
        form.appendChild(bouton);

        carte.appendChild(titre);
        carte.appendChild(desc);
        carte.appendChild(form);
        carte.appendChild(msg);
        overlay.appendChild(carte);

        (document.body || document.documentElement).appendChild(overlay);

        form.addEventListener("submit", function (e) {
            if (e && e.preventDefault) e.preventDefault();

            var infos = {
                entreprise: nettoyerTexte(champEntreprise.input.value),
                responsable: nettoyerTexte(champResponsable.input.value),
                email: nettoyerTexte(champEmail.input.value),
                telephone: nettoyerTexte(champTelephone.input.value)
            };

            if (!infos.entreprise || !infos.responsable || !infos.email || !infos.telephone) {
                msg.style.color = "#dc2626";
                msg.textContent = "Veuillez remplir tous les champs.";
                return;
            }

            bouton.disabled = true;
            bouton.textContent = "Activation en cours...";
            msg.style.color = "#475569";
            msg.textContent = "Enregistrement de votre inscription...";

            envoyerInscriptionAuServeur(infos)
                .then(function (res) {
                    if (res && res.autorise === true) {
                        sauvegarderSession(
                            res.code,
                            res.entreprise || infos.entreprise,
                            infos.responsable,
                            infos.email,
                            infos.telephone,
                            res.expiration
                        );
                        msg.style.color = "#16a34a";
                        msg.textContent = "Inscription réussie ! Accès activé pour 20 jours.";
                        setTimeout(function () {
                            retirerVerrou();
                        }, 400);
                    } else {
                        msg.style.color = "#dc2626";
                        msg.textContent = (res && res.raison) ? res.raison : "Inscription refusée.";
                        bouton.disabled = false;
                        bouton.textContent = "Démarrer mon accès (20 jours)";
                    }
                })
                .catch(function () {
                    msg.style.color = "#dc2626";
                    msg.textContent = "Impossible d'envoyer l'inscription (vérifiez la connexion internet ou l'URL du script).";
                    bouton.disabled = false;
                    bouton.textContent = "Démarrer mon accès (20 jours)";
                });
        });
    }

    function demarrer() {
        if (sessionValide()) {
            retirerVerrou();
        } else {
            afficherInscription(
                "Veuillez vous inscrire pour activer votre accès de 20 jours avant d'accéder à l'application."
            );
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", demarrer);
    } else {
        demarrer();
    }

    setInterval(function () {
        if (!sessionValide()) {
            afficherInscription(
                "Votre période d'accès est écoulée. Veuillez renouveler votre inscription pour continuer."
            );
        }
    }, 60000);
})();
