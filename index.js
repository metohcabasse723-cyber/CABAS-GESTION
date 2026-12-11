/* =====================================================================
   CABAS GESTION — VÉRIFICATION PAIEMENT (30 JOURS + GOOGLE APPS SCRIPT)
   ===================================================================== */

(function () {
    "use strict";

    // Remplace par l'URL de déploiement de ton Google Apps Script
    var API_URL = "https://script.google.com/macros/s/AKfycbz5z2c3Fl5hkR3ogqy3sxpBuCO_SXQ3oCZsrLVS4dIqcvMlhEro2lbXAef_wabjDAdu/exec";

    // Durée du cycle d'accès après validation : 30 jours
    var DUREE_CYCLE_MS = 30 * 24 * 60 * 60 * 1000;

    // Clé de stockage de la session
    var CLE_SESSION = "cabas_gs_session_30j_v1";
    var memoireSession = null;

    function nettoyerCode(val) {
        if (typeof val !== "string") return "";
        return val.replace(/^\s+|\s+$/g, "").toUpperCase();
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

    function sauvegarderSession(code, entreprise, expirationServeur) {
        var payload = JSON.stringify({
            code: nettoyerCode(code),
            entreprise: entreprise || "",
            expirationServeur: expirationServeur || "",
            debutCycle: Date.now()
        });

        memoireSession = payload;

        try {
            if (window.localStorage) {
                window.localStorage.setItem(CLE_SESSION, payload);
            }
        } catch (e) {}

        ecrireCookie(CLE_SESSION, payload, 35);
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
            if (!obj || typeof obj.debutCycle !== "number" || !obj.code) {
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

    function session30JoursValide() {
        var session = lireSession();
        if (!session) return false;

        var ecoule = Date.now() - session.debutCycle;
        if (ecoule < 0 || ecoule >= DUREE_CYCLE_MS) {
            effacerSession();
            return false;
        }

        // Vérifie aussi si la date d'expiration enregistrée côté feuille est dépassée
        if (session.expirationServeur) {
            var fin = new Date(session.expirationServeur + "T23:59:59");
            if (!isNaN(fin.getTime()) && Date.now() > fin.getTime()) {
                effacerSession();
                return false;
            }
        }

        return true;
    }

    function verifierCodeAuServeur(code) {
        var url = API_URL + (API_URL.indexOf("?") === -1 ? "?" : "&") +
            "code=" + encodeURIComponent(nettoyerCode(code)) +
            "&_=" + Date.now();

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
        try {
            document.documentElement.style.overflow = "";
            if (document.body) document.body.style.overflow = "";
        } catch (e) {}
    }

    function afficherVerrou(texteMotif) {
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
            "max-width: 420px",
            "padding: 28px 24px",
            "border-radius: 12px",
            "box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35)",
            "text-align: center",
            "box-sizing: border-box"
        ].join(";");

        var titre = document.createElement("h2");
        titre.textContent = "Vérification de paiement";
        titre.style.cssText = "margin: 0 0 10px 0; font-size: 22px;";

        var desc = document.createElement("p");
        desc.textContent = texteMotif || "Saisissez votre code de paiement pour activer 30 jours d'accès.";
        desc.style.cssText = "margin: 0 0 20px 0; font-size: 14px; line-height: 1.5; color: #475569;";

        var form = document.createElement("form");
        var input = document.createElement("input");
        input.type = "text";
        input.placeholder = "Entrez votre code de paiement";
        input.required = true;
        input.autocomplete = "off";
        input.style.cssText = [
            "width: 100%",
            "padding: 13px 14px",
            "font-size: 15px",
            "border: 1px solid #cbd5e1",
            "border-radius: 8px",
            "margin-bottom: 14px",
            "box-sizing: border-box"
        ].join(";");

        var bouton = document.createElement("button");
        bouton.type = "submit";
        bouton.textContent = "Vérifier et accéder";
        bouton.style.cssText = [
            "width: 100%",
            "padding: 13px 16px",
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

        form.appendChild(input);
        form.appendChild(bouton);
        carte.appendChild(titre);
        carte.appendChild(desc);
        carte.appendChild(form);
        carte.appendChild(msg);
        overlay.appendChild(carte);

        (document.body || document.documentElement).appendChild(overlay);

        form.addEventListener("submit", function (e) {
            if (e && e.preventDefault) e.preventDefault();

            var code = nettoyerCode(input.value);
            if (!code) return;

            bouton.disabled = true;
            bouton.textContent = "Vérification en cours...";
            msg.style.color = "#475569";
            msg.textContent = "Connexion au service de vérification...";

            verifierCodeAuServeur(code)
                .then(function (res) {
                    if (res && res.autorise === true) {
                        sauvegarderSession(code, res.entreprise, res.expiration);
                        msg.style.color = "#16a34a";
                        msg.textContent = "Accès validé pour 30 jours !";
                        setTimeout(function () {
                            retirerVerrou();
                        }, 350);
                    } else {
                        msg.style.color = "#dc2626";
                        msg.textContent = (res && res.raison) ? res.raison : "Code invalide ou paiement non confirmé.";
                        bouton.disabled = false;
                        bouton.textContent = "Vérifier et accéder";
                    }
                })
                .catch(function () {
                    msg.style.color = "#dc2626";
                    msg.textContent = "Impossible de vérifier le code (vérifiez la connexion internet ou l'URL du script).";
                    bouton.disabled = false;
                    bouton.textContent = "Vérifier et accéder";
                });
        });
    }

    function demarrer() {
        if (session30JoursValide()) {
            retirerVerrou();
        } else {
            afficherVerrou(
                "Votre cycle de 30 jours est terminé ou aucun code valide n'est activé. Saisissez votre code de paiement."
            );
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", demarrer);
    } else {
        demarrer();
    }

    setInterval(function () {
        if (!session30JoursValide()) {
            afficherVerrou(
                "Vos 30 jours d'accès sont écoulés. Saisissez un nouveau code de paiement."
            );
        }
    }, 60000);
})();
