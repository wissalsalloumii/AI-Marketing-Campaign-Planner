/* ==========================================
   AI MARKETING CAMPAIGN PLANNER
   Connexion à n8n et gestion des validations
========================================== */

const WEBHOOK_URL = "http://localhost:5678/webhook/generate-campaign";

const campaignForm = document.getElementById("campaign-form");
const generateButton = document.getElementById("generate-button");
const loadingSection = document.getElementById("loading-section");
const resultSection = document.getElementById("campaign-result");
const errorMessage = document.getElementById("error-message");

const campaignSummary = document.getElementById("campaign-summary");
const calendarContainer = document.getElementById("calendar-container");
const validationBadge = document.getElementById("validation-badge");

const approveButton = document.getElementById("approve-button");
const showRejectButton = document.getElementById("show-reject-button");
const confirmRejectButton = document.getElementById("confirm-reject-button");

const rejectionForm = document.getElementById("rejection-form");
const rejectionReason = document.getElementById("rejection-reason");
const approvalActions = document.getElementById("approval-actions");
const decisionMessage = document.getElementById("decision-message");

let approveLink = "";
let rejectLink = "";
let submittedBrief = null;


/* ==========================================
   OUTILS
========================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove("hidden");
}

function hideError() {
    errorMessage.textContent = "";
    errorMessage.classList.add("hidden");
}

function setLoading(isLoading) {
    generateButton.disabled = isLoading;
    generateButton.textContent = isLoading
        ? "Génération en cours..."
        : "✦ Générer ma campagne";

    loadingSection.classList.toggle("hidden", !isLoading);
}

function resetApprovalInterface() {
    approveLink = "";
    rejectLink = "";

    approvalActions.classList.remove("hidden");
    rejectionForm.classList.add("hidden");
    decisionMessage.classList.add("hidden");

    rejectionReason.value = "";

    approveButton.disabled = false;
    showRejectButton.disabled = false;
    confirmRejectButton.disabled = false;
}


/* ==========================================
   1. RÉCUPÉRATION DU BRIEF MARKETING
========================================== */

function getCampaignBrief() {
    const formData = new FormData(campaignForm);
    const platforms = formData.getAll("platforms");

    if (platforms.length === 0) {
        throw new Error("Veuillez sélectionner au moins une plateforme.");
    }

    const budgetValue = formData.get("budget");

    return {
        brand: formData.get("brand").trim(),
        industry: formData.get("industry").trim(),
        product: formData.get("product").trim(),
        target_audience: formData.get("target_audience").trim(),
        objective: formData.get("objective").trim(),
        platforms,
        campaign_duration: formData.get("campaign_duration"),
        publication_frequency: formData.get("publication_frequency"),
        campaign_start_date: formData.get("campaign_start_date"),
        tone: formData.get("tone").trim(),
        budget: budgetValue === "" ? null : Number(budgetValue)
    };
}


/* ==========================================
   2. ENVOI DU BRIEF À N8N
========================================== */

campaignForm.addEventListener("submit", async event => {
    event.preventDefault();

    hideError();
    resultSection.classList.add("hidden");
    resetApprovalInterface();

    try {
        submittedBrief = getCampaignBrief();
    } catch (error) {
        showError(error.message);
        return;
    }

    setLoading(true);

    try {
        const response = await fetch(WEBHOOK_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(submittedBrief)
        });

        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}.`);
        }

        const responseText = await response.text();
        console.log("Réponse reçue de n8n :", response.status, response.headers.get("content-type"), responseText);
        const result = JSON.parse(responseText);

        console.log("Réponse brute de n8n :", result);

        displayCampaign(result);

    } catch (error) {
        console.error("Erreur de génération :", error);

        showError(
            "Impossible de communiquer avec n8n. " +
            "Détail : " + error.message
        );

    } finally {
        setLoading(false);
    }
});


/* ==========================================
   3. NORMALISATION DE LA RÉPONSE N8N
========================================== */

function normalizeResponse(response) {
    let data = response;
    let normalized = {};

    // Déballe les réponses n8n sans perdre les champs présents à l'extérieur
    // de data/body (par exemple approve_link et reject_link).
    while (data) {
        if (Array.isArray(data)) {
            data = data[0]?.json || data[0] || {};
        }

        if (typeof data === "string") {
            try {
                data = JSON.parse(data);
            } catch {
                throw new Error("Impossible de lire la réponse JSON de n8n.");
            }
        }

        if (!data || typeof data !== "object" || Array.isArray(data)) break;

        normalized = { ...normalized, ...data };
        const nested = data.data ?? data.body;
        if (!nested || nested === data) break;
        data = nested;
    }

    if (!normalized.content_calendar && data && typeof data === "object") {
        normalized = { ...normalized, ...data };
    }

    if (Object.keys(normalized).length === 0) {
        throw new Error("La réponse reçue de n8n est invalide.");
    }

    return normalized;
}


/* ==========================================
   4. AFFICHAGE DU CALENDRIER
========================================== */

function displayCampaign(response) {
    console.log("ÉTAPE 1 : displayCampaign est appelée", response);
    const data = normalizeResponse(response);

    if (data.validation?.valid === false) {
        throw new Error(
            "Le calendrier n'a pas passé la validation : " +
            (data.validation.errors || []).join(" | ")
        );
    }

    let posts = data.content_calendar;

    if (typeof posts === "string") {
        try {
            posts = JSON.parse(posts);
        } catch {
            throw new Error("Le calendrier reçu n'est pas un JSON valide.");
        }
    }

    if (!Array.isArray(posts) || posts.length === 0) {
        throw new Error("Aucune publication n'a été reçue.");
    }

    // Récupération des liens de validation
    const approvalUrl = data.approve_link || data.approval_link;
    const rejectionUrl = data.reject_link;

    if (!approvalUrl || !rejectionUrl) {
        console.error("Réponse n8n reçue :", data);

        throw new Error(
            "Les liens de validation sont absents de la réponse HTTP de n8n. " +
            "Vérifiez la sortie du nœud Respond to Webhook."
        );
    }

    approveLink = approvalUrl;
    rejectLink = rejectionUrl;

    console.log("Liens de validation après affectation :", {
        approvalUrl,
        rejectionUrl,
        approveLink,
        rejectLink
    });

    const duration =
        data.duration_days ??
        submittedBrief?.campaign_duration ??
        "—";

    displaySummary(data, posts, duration);
    displayPosts(posts);

    validationBadge.textContent =
        data.validation?.valid === true
            ? "✓ Calendrier validé"
            : "Calendrier généré";

    resultSection.classList.remove("hidden");
    resultSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


/* ==========================================
   5. RÉSUMÉ DE LA CAMPAGNE
========================================== */

function displaySummary(data, posts, duration) {
    campaignSummary.innerHTML = `
        <div class="summary-card">
            <span>Campagne</span>
            <strong>${escapeHTML(data.campaign_name || data.brand || "Campagne")}</strong>
        </div>

        <div class="summary-card">
            <span>Durée</span>
            <strong>${escapeHTML(duration)} jours</strong>
        </div>

        <div class="summary-card">
            <span>Nombre de publications</span>
            <strong>${posts.length}</strong>
        </div>
    `;
}


/* ==========================================
   6. AFFICHAGE DES PUBLICATIONS
========================================== */


function displayPosts(posts) {
    calendarContainer.innerHTML = posts.map((post, index) => {

        const hashtags = Array.isArray(post.hashtags)
            ? post.hashtags.join(" ")
            : post.hashtags || "";

        return `
            <article class="post-card">

                <div class="post-header">
                    <span class="post-number">
                        PUBLICATION ${index + 1}
                    </span>

                    <div class="post-meta">
                        <span class="post-tag">
                            ${escapeHTML(post.platform)}
                        </span>

                        <span class="post-tag">
                            ${escapeHTML(post.format)}
                        </span>
                    </div>
                </div>

                <div class="post-date">
                    Jour ${escapeHTML(post.day)} · ${escapeHTML(post.date)}
                </div>

                <h4>${escapeHTML(post.topic)}</h4>

                <div class="creative-section">
                    <h5>✦ Concept créatif</h5>
                    <p>${escapeHTML(post.creative_concept || "Non renseigné")}</p>
                </div>

                <div class="creative-section">
                    <h5>🎯 Accroche</h5>
                    <p>${escapeHTML(post.hook || "Non renseignée")}</p>
                </div>

                <div class="creative-section">
                    <h5>🎨 Idée visuelle</h5>
                    <p>${escapeHTML(post.visual_idea || "Non renseignée")}</p>
                </div>

                <div class="creative-section">
                    <h5>📸 Direction artistique et réalisation</h5>
                    <p>${escapeHTML(post.visual_direction || "Non renseignée")}</p>
                </div>

                <div class="post-content">
                    <p>
                        <strong>Pilier de contenu :</strong>
                        ${escapeHTML(post.content_pillar)}
                    </p>

                    <p>
                        <strong>Caption :</strong>
                    </p>
                    <p>${escapeHTML(post.caption)}</p>

                    <p>
                        <strong>Hashtags :</strong>
                    </p>
                    <p class="hashtags">${escapeHTML(hashtags)}</p>

                    <p>
                        <strong>Appel à l'action :</strong>
                        ${escapeHTML(post.call_to_action)}
                    </p>

                    <p>
                        <strong>Objectif :</strong>
                        ${escapeHTML(post.objective)}
                    </p>

                    <p>
                        <strong>Statut :</strong>
                        ${escapeHTML(post.status)}
                    </p>
                </div>

            </article>
        `;
    }).join("");
}



/* ==========================================
   7. ENVOI ET AFFICHAGE DE LA DÉCISION
========================================== */

async function sendDecision(url, decision, reason = "") {
    hideError();

    try {
        const requestUrl = new URL(url);

        if (decision === "reject") {
            requestUrl.searchParams.set("rejection_reason", reason);
        }

        const response = await fetch(requestUrl.toString(), {
            method: "GET"
        });

        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}.`);
        }

        // La réponse brute de n8n n'est pas affichée à l'utilisateur.
        const result = await response.text();

        console.log("Réponse de validation n8n :", result);

        approvalActions.classList.add("hidden");
        rejectionForm.classList.add("hidden");

        decisionMessage.classList.remove("hidden");
        decisionMessage.classList.remove("approved", "rejected");

        if (decision === "approve") {
            decisionMessage.classList.add("approved");
            decisionMessage.innerHTML = `
                <div class="decision-icon">✓</div>
                <h3>Calendrier approuvé !</h3>
                <p>
                    Votre calendrier marketing a été approuvé
                    avec succès.
                </p>
                <span class="decision-status">APPROUVÉ</span>
            `;
        } else {
            decisionMessage.classList.add("rejected");
            decisionMessage.innerHTML = `
                <div class="decision-icon">✕</div>
                <h3>Calendrier rejeté</h3>
                <p>
                    Le calendrier marketing a été rejeté.
                </p>
                <div class="rejection-summary">
                    <strong>Motif du rejet :</strong>
                    <p>${escapeHTML(reason)}</p>
                </div>
                <span class="decision-status">REJETÉ</span>
            `;
        }

        decisionMessage.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    } catch (error) {
        console.error("Erreur lors de la décision :", error);

        showError(
            "Impossible de confirmer la décision depuis l'interface. " +
            "Vérifiez l'exécution dans n8n. " +
            "Détail : " + error.message
        );

        approveButton.disabled = false;
        confirmRejectButton.disabled = false;
    }
}


/* ==========================================
   8. APPROBATION DU CALENDRIER
========================================== */

approveButton.addEventListener("click", async () => {
    if (!approveLink) {
        showError("Le lien d'approbation est introuvable.");
        return;
    }

    const confirmed = confirm(
        "Voulez-vous vraiment approuver ce calendrier marketing ?"
    );

    if (!confirmed) return;

    approveButton.disabled = true;
    showRejectButton.disabled = true;

    await sendDecision(approveLink, "approve");
});


/* ==========================================
   9. AFFICHAGE DU FORMULAIRE DE REJET
========================================== */

showRejectButton.addEventListener("click", () => {
    rejectionForm.classList.remove("hidden");
    rejectionReason.focus();
});


/* ==========================================
   10. REJET DU CALENDRIER
========================================== */

confirmRejectButton.addEventListener("click", async () => {
    const reason = rejectionReason.value.trim();

    if (!reason) {
        alert("Veuillez indiquer un motif de rejet.");
        rejectionReason.focus();
        return;
    }

    if (!rejectLink) {
        showError("Le lien de rejet est introuvable.");
        return;
    }

    const confirmed = confirm(
        "Confirmez-vous le rejet de ce calendrier ?"
    );

    if (!confirmed) return;

    confirmRejectButton.disabled = true;
    showRejectButton.disabled = true;

    await sendDecision(rejectLink, "reject", reason);
});
