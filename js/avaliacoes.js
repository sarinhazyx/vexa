(() => {
    const storageKey = "vexa_avaliacoes";
    const notificationsKey = "vexa_notificacoes";
    const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

    function read() {
        try {
            const value = JSON.parse(localStorage.getItem(storageKey) || "[]");
            return Array.isArray(value) ? value : [];
        } catch { return []; }
    }

    function reviewsFor(targetType, targetId) {
        return read().filter(item => item.targetType === targetType && String(item.targetId) === String(targetId));
    }

    function getForProject(projectId, reviewerType, reviewerId, targetType, targetId) {
        return read().find(item => Number(item.projectId) === Number(projectId)
            && item.reviewerType === reviewerType && String(item.reviewerId) === String(reviewerId)
            && item.targetType === targetType && String(item.targetId) === String(targetId)) || null;
    }

    function summaryHtml(targetType, targetId) {
        const entries = reviewsFor(targetType, targetId).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        if (!entries.length) return '<p class="rating-empty">Ainda não possui avaliações.</p>';
        const average = entries.reduce((sum, item) => sum + Number(item.rating), 0) / entries.length;
        const distribution = [5, 4, 3, 2, 1].map(stars => {
            const count = entries.filter(item => Number(item.rating) === stars).length;
            return `<span class="rating-distribution"><span>${stars} ${stars === 1 ? "estrela" : "estrelas"}</span><span class="rating-bar"><i style="width:${Math.round(count / entries.length * 100)}%"></i></span><span>${count}</span></span>`;
        }).join("");
        const comments = entries.map(item => `<article class="rating-review" id="rating-review-${escapeHtml(item.id)}"><div class="rating-review-heading"><strong>${escapeHtml(item.reviewerName || "Participante VEXA")}</strong><span aria-label="${Number(item.rating)} de 5 estrelas">${"★".repeat(Number(item.rating))}${"☆".repeat(5 - Number(item.rating))}</span></div><p>${escapeHtml(item.comment || "Sem comentário.")}</p><small>${escapeHtml(item.projectName || "Projeto")}${item.createdAt ? ` · ${escapeHtml(new Date(item.createdAt).toLocaleDateString("pt-BR"))}` : ""}</small></article>`).join("");
        return `<div class="rating-summary"><div class="rating-average"><strong>${average.toFixed(1)}</strong><span aria-hidden="true">★</span><small>${entries.length} ${entries.length === 1 ? "avaliação" : "avaliações"}</small></div><div class="rating-distributions">${distribution}</div></div><div class="rating-reviews">${comments}</div>`;
    }

    function formHtml({ projectId, applicationId, reviewerType, reviewerId, reviewerName, targetType, targetId, targetName }) {
        const previous = getForProject(projectId, reviewerType, reviewerId, targetType, targetId);
        if (previous) return `<div class="rating-sent"><strong>Avaliação enviada</strong>${summaryHtmlForRecord(previous)}<small>${escapeHtml(previous.comment || "Sem comentário.")}</small></div>`;
        return `<form class="rating-form" data-review-form data-project-id="${escapeHtml(projectId)}" data-application-id="${escapeHtml(applicationId || "")}" data-reviewer-type="${escapeHtml(reviewerType)}" data-reviewer-id="${escapeHtml(reviewerId)}" data-reviewer-name="${escapeHtml(reviewerName)}" data-target-type="${escapeHtml(targetType)}" data-target-id="${escapeHtml(targetId)}" data-target-name="${escapeHtml(targetName)}"><h3>Avaliar ${escapeHtml(targetName)}</h3><label>Nota <select name="rating" required><option value="">Selecione de 1 a 5</option><option value="5">5 estrelas</option><option value="4">4 estrelas</option><option value="3">3 estrelas</option><option value="2">2 estrelas</option><option value="1">1 estrela</option></select></label><label>Comentário (opcional)<textarea name="comment" rows="3" maxlength="1000" placeholder="Conte como foi a experiência"></textarea></label><button class="btn-primary" type="submit">Enviar avaliação</button></form>`;
    }

    function summaryHtmlForRecord(item) {
        return `<span aria-label="${Number(item.rating)} de 5 estrelas">${"★".repeat(Number(item.rating))}${"☆".repeat(5 - Number(item.rating))}</span>`;
    }

    function submit(input) {
        const rating = Number(input.rating);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, reason: "rating" };
        const entries = read();
        const duplicate = entries.find(item => Number(item.projectId) === Number(input.projectId)
            && item.reviewerType === input.reviewerType && String(item.reviewerId) === String(input.reviewerId)
            && item.targetType === input.targetType && String(item.targetId) === String(input.targetId));
        if (duplicate) return { ok: false, reason: "duplicate", review: duplicate };
        const id = `rating-${input.projectId}-${input.reviewerType}-${input.reviewerId}-${input.targetType}-${input.targetId}`;
        const review = {
            id, projectId: Number(input.projectId), applicationId: input.applicationId || null,
            companyId: String(input.companyId || "technova"), freelancerId: Number(input.freelancerId),
            reviewerType: input.reviewerType, reviewerId: String(input.reviewerId), reviewerName: input.reviewerName,
            targetType: input.targetType, targetId: String(input.targetId), targetName: input.targetName,
            rating, comment: String(input.comment || "").trim(), projectName: input.projectName,
            createdAt: new Date().toISOString()
        };
        entries.push(review);
        localStorage.setItem(storageKey, JSON.stringify(entries));

        let notifications;
        try { notifications = JSON.parse(localStorage.getItem(notificationsKey) || "[]"); } catch { notifications = []; }
        if (!Array.isArray(notifications)) notifications = [];
        const recipient = review.targetType === "company" ? "empresa" : `freelancer:${review.targetId}`;
        const notificationId = `rating-received-${review.id}`;
        if (!notifications.some(item => item.id === notificationId)) {
            notifications.unshift({ id: notificationId, type: "rating-received", recipient, sender: review.reviewerName, projectId: review.projectId, projectName: review.projectName, applicationId: review.applicationId, ratingId: review.id, status: `${rating}/5`, preview: `${review.reviewerName} enviou uma avaliação sobre ${review.projectName}.`, timestamp: review.createdAt, read: false });
            localStorage.setItem(notificationsKey, JSON.stringify(notifications));
        }
        window.dispatchEvent(new CustomEvent("vexa:ratings-updated", { detail: review }));
        return { ok: true, review };
    }

    window.VexaReviews = { read, reviewsFor, getForProject, summaryHtml, formHtml, submit };
})();
