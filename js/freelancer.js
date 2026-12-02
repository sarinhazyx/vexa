const opportunities = [
    { id: 1, title: "Identidade visual completa para startup", company: "TechNova", category: "Design", mode: "Remoto", type: "Projeto pontual", budget: 3500, date: "Hoje", description: "Criação de identidade visual completa para uma startup em fase de lançamento.", requirements: "Experiência em identidade visual e domínio de Adobe Illustrator ou Figma." },
    { id: 2, title: "Desenvolvimento de site institucional (React)", company: "CodeLab", category: "Desenvolvimento", mode: "Híbrido", type: "Projeto pontual", budget: 6000, date: "Ontem", description: "Desenvolvimento de um site institucional responsivo usando React.", requirements: "React, APIs REST, componentes acessíveis e experiência em performance web." },
    { id: 3, title: "Edição de vídeos para canal no YouTube", company: "ContentPlus", category: "Vídeo", mode: "Remoto", type: "Contrato recorrente", budget: 1200, date: "Há 2 dias", description: "Edição semanal de vídeos para um canal voltado a tecnologia e inovação.", requirements: "Premiere ou DaVinci Resolve, motion graphics e entrega dentro do prazo." },
    { id: 4, title: "Gestão de tráfego pago (Google Ads)", company: "Growth360", category: "Marketing", mode: "Remoto", type: "Contrato recorrente", budget: 4000, date: "Há 3 dias", description: "Gestão e otimização de campanhas do Google Ads para uma empresa de tecnologia.", requirements: "Experiência em campanhas de pesquisa, métricas, testes e relatórios." },
    { id: 5, title: "Landing page para startup", company: "GreenLab", category: "Desenvolvimento", mode: "Remoto", type: "Projeto pontual", budget: 2800, date: "Há 4 dias", description: "Landing page responsiva para lançamento de uma plataforma de sustentabilidade.", requirements: "HTML, CSS, JavaScript e conhecimento em SEO técnico." },
    { id: 6, title: "Campanha de conteúdo para redes sociais", company: "Aurora Café", category: "Marketing", mode: "Presencial", type: "Tempo parcial", budget: 3200, date: "Há 5 dias", description: "Planejamento e produção de conteúdo mensal para redes sociais.", requirements: "Planejamento editorial, criação visual e gestão de comunidade." },
    { id: 7, title: "Artigos para blog corporativo", company: "Atlas Consultoria", category: "Redação", mode: "Remoto", type: "Contrato recorrente", budget: 1800, date: "Há 6 dias", description: "Produção de artigos sobre gestão, inovação e transformação digital.", requirements: "Boa redação, experiência em SEO e adaptação ao público corporativo." },
    { id: 8, title: "Consultoria em design system", company: "Nova Saúde", category: "Consultoria", mode: "Híbrido", type: "Tempo parcial", budget: 5200, date: "Há 7 dias", description: "Estruturação de design system para produtos digitais de saúde.", requirements: "Experiência com design systems, acessibilidade e documentação." }
];

let applications = [
    { title: "Identidade visual completa para startup", company: "TechNova", date: "26/11/2026", status: "Em análise", statusClass: "pending", applicationId: "proposta-1-1", projectId: 1, freelancerId: 1, projectName: "Identidade visual completa para startup" },
    { title: "Desenvolvimento de site institucional", company: "CodeLab", date: "22/11/2026", status: "Em análise", statusClass: "pending" },
    { title: "Landing page para startup", company: "GreenLab", date: "19/11/2026", status: "Aprovada", statusClass: "accepted" },
    { title: "Identidade visual", company: "Flora Studio", date: "15/11/2026", status: "Não selecionada", statusClass: "rejected" }
];

// Integração local com a área empresarial (mesma origem).
function vexaRead(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function vexaSafe(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
const empresaLocal = vexaRead("vexa_empresa", {});
let projetosLocais = vexaRead("vexa_projetos", []);
function mapCompanyProject(project) {
    const requirements = [
        ...(Array.isArray(project.requirements) ? project.requirements : project.requirements ? [project.requirements] : []),
        ...(Array.isArray(project.requisitos) ? project.requisitos : project.requisitos ? [project.requisitos] : [])
    ];
    const skills = Array.isArray(project.habilidades) ? project.habilidades : [];
    if (skills.length) requirements.push("Habilidades: " + skills.join(", "));
    const deliverables = Array.isArray(project.entregaveis) ? project.entregaveis.join(", ") : project.deliverables || project.entregaveis || "";
    return {
        id: Number(project.id),
        title: vexaSafe(project.nome),
        company: vexaSafe(empresaLocal.nome || "TechNova"),
        category: vexaSafe(project.categoria),
        mode: project.modo || "Remoto",
        type: project.tipo || "Projeto pontual",
        budget: Number(project.orcamento ?? project.budget ?? 0),
        date: project.publicadoEm ? new Date(project.publicadoEm).toLocaleDateString("pt-BR") : "Hoje",
        publishedAt: project.publicadoEm ? new Date(project.publicadoEm).toLocaleString("pt-BR") : "",
        description: vexaSafe(project.descricao),
        requirements: requirements.map(vexaSafe),
        deadline: project.deadline || project.prazo || "",
        deliverables: vexaSafe(deliverables),
        status: project.status || "",
        customCompanyProject: true
    };
}
for (const p of projetosLocais.filter(p => Number(p.id) > 100)) {
    opportunities.unshift(mapCompanyProject(p));
}
applications = vexaRead("vexa_candidaturas", applications);
for (const a of applications) {
    const p = projetosLocais.find(p => p.id === a.projectId && p.id > 100);
    if (p?.contratado) { a.status = p.contratado === a.freelancerId ? "Aprovada" : "Não selecionada"; a.statusClass = p.contratado === a.freelancerId ? "accepted" : "rejected"; }
}

const grid = document.getElementById("projectGrid");
let activeCategory = "";
let modalReturnFocus = null;
let selectedOpportunityId = null;
let browseScrollY = 0;
let detailsReturnFocus = null;
const favoriteStorageKey = "vexa_favoritos_freelancer_1";
const storedFavoriteIds = vexaRead(favoriteStorageKey, []);
const favoriteOpportunityIds = new Set((Array.isArray(storedFavoriteIds) ? storedFavoriteIds : []).map(Number).filter(Number.isFinite));

function normalizeText(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function formatBudget(value) {
    return value === 0 ? "A combinar" : `R$ ${value.toLocaleString("pt-BR")}`;
}

function icon(name) {
    const paths = {
        company: '<path d="M4 20h16M6 20V6l6-3 6 3v14M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 20v-4h4v4"/>'
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
}

function renderProjects() {
    const search = normalizeText(document.getElementById("heroSearch").value);
    const sort = document.getElementById("sortFilter").value;
    const budgetLimit = Number(document.getElementById("budgetRange").value);
    const selectedTypes = [...document.querySelectorAll('input[name="type"]:checked')].map(input => input.value);
    const selectedModes = [...document.querySelectorAll('input[name="mode"]:checked')].map(input => input.value);
    const favoritesOnly = document.getElementById("onlyFavoriteProjects").checked;

    let items = opportunities.filter(item => {
        if (item.company === "TechNova" || item.customCompanyProject) {
            const project = findCompanyProject(item.id);
            if (project && !projectAcceptsApplications(project)) return false;
        }
        return (
        (!activeCategory || item.category === activeCategory) &&
        (!search || normalizeText(`${item.title} ${item.company} ${item.category} ${item.description} ${item.requirements} ${item.type} ${item.mode}`).includes(search)) &&
        item.budget <= budgetLimit &&
        (!favoritesOnly || favoriteOpportunityIds.has(Number(item.id))) &&
        (!selectedTypes.length || selectedTypes.includes(item.type)) &&
        (!selectedModes.length || selectedModes.includes(item.mode))
        );
    });

    if (sort === "budget") items.sort((a, b) => b.budget - a.budget);

    document.getElementById("resultCount").textContent = `(${items.length})`;
    const emptyHeading = favoritesOnly && favoriteOpportunityIds.size === 0 ? "Nenhum favorito salvo" : "Nenhum projeto encontrado";
    const emptyMessage = favoritesOnly && favoriteOpportunityIds.size === 0
        ? "Voc\u00ea ainda n\u00e3o possui projetos favoritos."
        : "Tente ajustar a busca ou limpar alguns filtros.";
    grid.innerHTML = items.length ? items.map(item => `
        <article class="project-card">
            <div class="project-image">
                <span class="project-category">${item.category}</span>
                <button class="favorite-toggle${favoriteOpportunityIds.has(item.id) ? " is-favorite" : ""}" type="button" data-favorite-project="${item.id}" aria-pressed="${favoriteOpportunityIds.has(item.id)}" aria-label="${favoriteOpportunityIds.has(item.id) ? "Remover" : "Adicionar"} ${item.title} ${favoriteOpportunityIds.has(item.id) ? "dos" : "aos"} favoritos">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.7c0 4.5-8.8 10.2-8.8 10.2S3.2 13.2 3.2 8.7A4.6 4.6 0 0 1 12 6.3a4.6 4.6 0 0 1 8.8 2.4Z"/></svg>
                </button>
            </div>
            <div class="project-body">
                <h3>${item.title}</h3>
                <div class="project-meta">
                    <span>${icon("company")}${item.company}</span>
                    <span>${item.category}</span>
                    <span>${item.mode}</span>
                    <span>${item.type}</span>
                </div>
                <p class="project-description">${item.description}</p>
                <div class="project-footer">
                    <div><strong class="project-budget">${formatBudget(item.budget)}</strong><span class="project-budget-label">Orçamento do projeto</span></div>
                    <button class="project-arrow" type="button" data-open-project="${item.id}">Ver projeto <span aria-hidden="true">→</span></button>
                </div>
            </div>
        </article>`).join("") : `<div class="empty-state"><h3>${emptyHeading}</h3><p>${emptyMessage}</p></div>`;
}

function renderApplications() {
    const labels = { pending: "Pendente", reviewing: "Em análise", accepted: "Aprovada", rejected: "Recusada", superseded: "Responsável substituído", "selection-ended": "Seleção encerrada", "proposal-cancelled": "Proposta cancelada pela Empresa", "partnership-ended": "Parceria encerrada pela Empresa" };
    document.getElementById("applicationsBody").innerHTML = applications.map(app => {
        const project = projetosLocais.find(item => Number(item.id) === Number(app.projectId));
        const isResponsible = project && Number(project.responsavelId || project.contratado) === Number(currentFreelancerId) && project.responsavelCandidaturaId === app.applicationId;
        const projectIsCancelled = project && normalizeText(project.status || "") === "cancelado";
        return `<tr id="freelancer-application-${escapeFreelancerText(app.applicationId || app.projectId || app.title)}"><td data-label="Oportunidade"><strong>${escapeFreelancerText(app.title || app.projectName)}</strong>${app.message ? `<small class="application-message-preview">${escapeFreelancerText(app.message)}</small>` : ""}</td><td data-label="Empresa">${escapeFreelancerText(app.company)}</td><td data-label="Enviado em">${escapeFreelancerText(app.date)}</td><td data-label="Status"><span class="status ${escapeFreelancerText(app.statusClass || "pending")}">${labels[app.statusClass] || escapeFreelancerText(app.status)}</span>${isResponsible ? `<small class="application-responsible-label">Responsável pelo projeto</small>` : ""}${projectIsCancelled ? `<small class="application-cancelled-label">Projeto cancelado</small>` : ""}</td><td data-label="Ações"><div class="application-row-actions">${project && opportunities.some(item => Number(item.id) === Number(project.id)) ? `<button type="button" class="btn-text" data-open-tracked-project="${Number(project.id)}">Ver projeto</button>` : ""}${app.applicationId && app.projectId ? `<button type="button" class="btn-text" data-open-project-chat="${Number(app.projectId)}" data-chat-application="${escapeFreelancerText(app.applicationId)}">Conversa</button>` : ""}</div></td></tr>`;
    }).join("");
    document.getElementById("totalApplications").textContent = applications.length;
    document.getElementById("pendingApplications").textContent = applications.filter(app => ["pending", "reviewing"].includes(app.statusClass)).length;
    document.getElementById("acceptedApplications").textContent = applications.filter(app => app.statusClass === "accepted").length;
    renderFreelancerProjects();
}

function findCompanyProject(id) {
    return projetosLocais.find(project => Number(project.id) === Number(id) && (Number(id) > 100 || Number(id) === 1));
}

function projectAcceptsApplications(project) {
    return project && (project.status === "Aberto para candidaturas" || (project.status === "Em seleção" && project.recebendoCandidaturas === true));
}

function hasActiveApplication(projectId, freelancerId) {
    return applications.some(application =>
        Number(application.projectId) === Number(projectId)
        && Number(application.freelancerId) === Number(freelancerId)
        && ["pending", "reviewing", "accepted"].includes(application.statusClass || "pending")
    );
}

function renderFreelancerProjects() {
    const section = document.getElementById("freelancerProjectsSection");
    if (!section) return;
    const tracked = projetosLocais.filter(project => {
        const assigned = Number(project.responsavelId || project.contratado) === currentFreelancerId;
        const hasHistory = project.status === "Cancelado" && applications.some(application => Number(application.projectId) === Number(project.id) && Number(application.freelancerId) === currentFreelancerId);
        return (assigned && ["Em seleção", "Em andamento", "Concluído"].includes(project.status)) || hasHistory;
    });
    section.hidden = tracked.length === 0;
    section.innerHTML = tracked.map(project => {
        const applicationId = project.responsavelCandidaturaId || applications.find(application => Number(application.projectId) === Number(project.id) && Number(application.freelancerId) === currentFreelancerId)?.applicationId || `proposta-${project.id}-${currentFreelancerId}`;
        const budget = project.orcamento ?? project.budget;
        const start = project.iniciadoEm ? new Date(project.iniciadoEm).toLocaleDateString("pt-BR") : "Não informado";
        return `<article class="freelancer-project-card" id="freelancer-project-${Number(project.id)}"><div><p class="eyebrow">TechNova</p><h2>${escapeFreelancerText(project.nome)}</h2><span class="proposal-status">${escapeFreelancerText(project.status)}</span></div><p>${budget ? `Orçamento: ${formatBudget(Number(budget))} · ` : ""}Início: ${start}</p><div><button class="btn-secondary" type="button" data-open-tracked-project="${Number(project.id)}">Ver detalhes</button><button class="btn-text" type="button" data-open-project-chat="${Number(project.id)}" data-chat-application="${escapeFreelancerText(applicationId)}">Abrir conversa</button></div></article>`;
    }).join("");
}

function syncFreelancerApplicationsFromStorage() {
    const stored = vexaRead("vexa_candidaturas", null);
    if (Array.isArray(stored)) applications = stored;
    projetosLocais = vexaRead("vexa_projetos", []);
    projetosLocais.filter(project => Number(project.id) > 100).forEach(project => {
        if (!opportunities.some(item => Number(item.id) === Number(project.id))) opportunities.unshift(mapCompanyProject(project));
    });
    applications.forEach(application => {
        const project = projetosLocais.find(item => Number(item.id) === Number(application.projectId));
        if (Number(project?.responsavelId || project?.contratado) === Number(application.freelancerId) && (!application.statusClass || application.statusClass === "pending")) {
            const accepted = true;
            application.status = accepted ? "Aprovada" : "Não selecionada";
            application.statusClass = accepted ? "accepted" : "rejected";
        }
    });
    renderApplications();
    renderProjects();
}

function renderProjectDetails(item) {
    selectedOpportunityId = item.id;
    const company = typeof item.company === "string" ? item.company.trim() : "";
    const mode = typeof item.mode === "string" ? item.mode.trim() : "";
    const type = typeof item.type === "string" ? item.type.trim() : "";
    const description = typeof item.description === "string" ? item.description.trim() : "";
    const requirements = Array.isArray(item.requirements)
        ? item.requirements.filter(value => typeof value === "string" && value.trim())
        : typeof item.requirements === "string" && item.requirements.trim()
            ? [item.requirements.trim()] : [];

    const category = typeof item.category === "string" ? item.category.trim() : "";
    const categoryLabel = document.getElementById("detailCategory");
    categoryLabel.textContent = category;
    categoryLabel.hidden = !category;
    document.getElementById("projectDetailsTitle").textContent = item.title || "";
    document.getElementById("detailCompanyLine").hidden = !company;
    document.getElementById("detailCompany").textContent = company;
    document.getElementById("detailModeGroup").hidden = !mode;
    document.getElementById("detailMode").textContent = mode;
    document.getElementById("detailTypeGroup").hidden = !type;
    document.getElementById("detailType").textContent = type;

    const descriptionSection = document.getElementById("descriptionSection");
    descriptionSection.hidden = !description;
    document.getElementById("detailDescription").textContent = description;

    const requirementsList = document.getElementById("detailRequirements");
    requirementsList.replaceChildren();
    requirements.forEach(requirement => {
        const itemElement = document.createElement("li");
        itemElement.textContent = requirement;
        requirementsList.append(itemElement);
    });
    document.getElementById("requirementsSection").hidden = requirements.length === 0;

    const additionalFields = [
        ["Prazo", item.deadline],
        ["Status", item.status],
        ["Publicado em", item.publishedAt],
        ["Condições", item.conditions],
        ["Entregáveis", item.deliverables],
        ["Informações adicionais", item.additionalInfo]
    ].filter(([, value]) => typeof value === "string" && value.trim());
    const additionalList = document.getElementById("detailAdditional");
    additionalList.replaceChildren();
    additionalFields.forEach(([label, value]) => {
        const row = document.createElement("div");
        const term = document.createElement("dt");
        const detail = document.createElement("dd");
        term.textContent = label;
        detail.textContent = value.trim();
        row.append(term, detail);
        additionalList.append(row);
    });
    document.getElementById("additionalSection").hidden = additionalFields.length === 0;

    document.getElementById("applyCompanyBlock").hidden = !company;
    document.getElementById("applyCompany").textContent = company;
    document.getElementById("applyBudgetBlock").hidden = !Number.isFinite(item.budget);
    document.getElementById("applyBudget").textContent = Number.isFinite(item.budget) ? formatBudget(item.budget) : "";
    document.getElementById("applyOpportunityId").value = item.id;
    const tracked = findCompanyProject(item.id);
    const assigned = tracked && Number(tracked.responsavelId || tracked.contratado) === currentFreelancerId;
    const appForm = document.getElementById("applicationForm");
    const notice = document.getElementById("projectTrackingNotice");
    if (assigned) {
        appForm.hidden = true;
        notice.hidden = false;
        notice.innerHTML = `<p>Projeto ${escapeFreelancerText(tracked.status)}. O estado oficial é gerenciado pela TechNova.</p>${tracked.responsavelCandidaturaId ? `<button class="btn-text" type="button" data-open-project-chat="${Number(tracked.id)}" data-chat-application="${escapeFreelancerText(tracked.responsavelCandidaturaId)}">Abrir conversa com a TechNova</button>` : ""}`;
    } else {
        const existing = hasActiveApplication(item.id, currentFreelancerId);
        const canApply = (!tracked || projectAcceptsApplications(tracked)) && !existing;
        appForm.hidden = !canApply;
        notice.hidden = canApply;
        notice.textContent = tracked && tracked.status !== "Aberto para candidaturas" ? `Este projeto está ${tracked.status} e não recebe novas candidaturas.` : "Você já enviou uma candidatura para este projeto.";
    }

    const offerItems = [];
    if (Number.isFinite(item.budget)) {
        offerItems.push({ icon: "wallet", label: "Valor do projeto", value: formatBudget(item.budget) });
    }
    if (mode) offerItems.push({ icon: "work", label: "Modelo de trabalho", value: mode });
    if (type) offerItems.push({ icon: "contract", label: "Tipo de projeto", value: type });

    [["deadline", "Prazo estimado", "calendar"], ["payment", "Forma de pagamento", "wallet"], ["benefits", "Benefícios", "benefit"], ["continuity", "Continuidade", "continuity"], ["deliverables", "Entregáveis", "contract"]].forEach(([field, label, iconName]) => {
        if (typeof item[field] === "string" && item[field].trim()) {
            offerItems.push({ icon: iconName, label, value: item[field].trim() });
        }
    });

    const offerGrid = document.getElementById("detailOffers");
    offerGrid.replaceChildren();
    offerItems.forEach(offer => {
        const element = document.createElement("div");
        element.className = "offer-item";
        const iconElement = document.createElement("span");
        iconElement.className = "offer-icon";
        iconElement.setAttribute("aria-hidden", "true");
        iconElement.innerHTML = detailOfferIcon(offer.icon);
        const copy = document.createElement("span");
        copy.className = "offer-copy";
        const label = document.createElement("small");
        label.textContent = offer.label;
        const value = document.createElement("strong");
        value.textContent = offer.value;
        copy.append(label, value);
        element.append(iconElement, copy);
        offerGrid.append(element);
    });
    document.getElementById("offersSection").hidden = offerItems.length === 0;

    document.getElementById("proposal").value = "";
    document.getElementById("proposalCount").textContent = "0/1000";
    clearResumeSelection();
}

function openDetails(id, trigger) {
    const item = opportunities.find(opportunity => opportunity.id === id);
    if (!item) return;
    browseScrollY = window.scrollY;
    detailsReturnFocus = trigger || document.activeElement;
    renderProjectDetails(item);
    showView("details");
    window.scrollTo({ top: 0, behavior: "auto" });
    document.getElementById("projectDetailsTitle").focus();
}

function returnToProjects() {
    showView("explore");
    window.scrollTo({ top: browseScrollY, behavior: "auto" });
    if (detailsReturnFocus instanceof HTMLElement) detailsReturnFocus.focus({ preventScroll: true });
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2600);
}

function showView(viewName) {
    document.querySelectorAll(".view").forEach(view => view.classList.remove("active"));
    document.querySelectorAll(".nav-link").forEach(link => link.classList.remove("active"));

    if (viewName === "applications") {
        document.getElementById("applicationsView").classList.add("active");
    } else if (viewName === "profile") {
        document.getElementById("profileView").classList.add("active");
        renderFreelancerRatings();
    } else if (viewName === "details") {
        document.getElementById("projectDetailsView").classList.add("active");
    } else if (viewName === "messages") {
        document.getElementById("messagesView").classList.add("active");
    } else if (viewName === "portfolio") {
        document.getElementById("portfolioView").classList.add("active");
        renderPortfolio();
    } else {
        document.getElementById("exploreView").classList.add("active");
    }

    const activeLink = document.querySelector(`[data-view="${viewName === "details" ? "explore" : viewName}"]`);
    if (activeLink) activeLink.classList.add("active");
}

grid.addEventListener("click", event => {
    const favoriteButton = event.target.closest("[data-favorite-project]");
    if (favoriteButton) {
        const id = Number(favoriteButton.dataset.favoriteProject);
        const isFavorite = favoriteOpportunityIds.has(id);
        if (isFavorite) favoriteOpportunityIds.delete(id);
        else favoriteOpportunityIds.add(id);
        localStorage.setItem(favoriteStorageKey, JSON.stringify([...favoriteOpportunityIds].sort((a, b) => a - b)));
        favoriteButton.classList.toggle("is-favorite", !isFavorite);
        favoriteButton.setAttribute("aria-pressed", String(!isFavorite));
        favoriteButton.setAttribute("aria-label", `${isFavorite ? "Adicionar" : "Remover"} ${favoriteButton.closest(".project-card").querySelector("h3").textContent} ${isFavorite ? "aos" : "dos"} favoritos`);
        if (document.getElementById("onlyFavoriteProjects").checked) renderProjects();
        return;
    }
    const button = event.target.closest("[data-open-project]");
    if (button) openDetails(Number(button.dataset.openProject), button);
});

document.addEventListener("click", event => {
    const detailsButton = event.target.closest("[data-open-tracked-project]");
    if (detailsButton) { openDetails(Number(detailsButton.dataset.openTrackedProject), detailsButton); return; }
    const chatButton = event.target.closest("[data-open-project-chat]");
    if (!chatButton) return;
    const projectId = Number(chatButton.dataset.openProjectChat);
    const applicationId = chatButton.dataset.chatApplication || `proposta-${projectId}-${currentFreelancerId}`;
    showFreelancerMessages();
    openFreelancerConversation(encodeURIComponent(projectConversationKey(projectId, applicationId)));
});

document.getElementById("clearFilters").addEventListener("click", () => {
    document.querySelectorAll('.filters input[type="checkbox"]').forEach(input => input.checked = false);
    document.getElementById("budgetRange").value = 20000;
    document.getElementById("budgetLabel").textContent = "R$ 20.000+";
    activeCategory = "";
    document.querySelectorAll(".category-card").forEach(card => card.classList.remove("active"));
    const allCategories = document.querySelector('.category-card[data-category=""]');
    allCategories.classList.add("active");
    document.querySelectorAll(".category-card").forEach(card => card.setAttribute("aria-pressed", String(card === allCategories)));
    document.getElementById("filtersPanel").classList.remove("open");
    document.getElementById("filterToggle").setAttribute("aria-expanded", "false");
    renderProjects();
});

document.getElementById("filterToggle").addEventListener("click", event => {
    const filters = document.getElementById("filtersPanel");
    const expanded = filters.classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded", String(expanded));
});

document.getElementById("onlyFavoriteProjects").addEventListener("change", renderProjects);

document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (document.getElementById("projectDetailsView").classList.contains("active")) {
        returnToProjects();
        return;
    }
    document.getElementById("filtersPanel").classList.remove("open");
    document.getElementById("filterToggle").setAttribute("aria-expanded", "false");
});

document.addEventListener("click", event => {
    const filters = document.getElementById("filtersPanel");
    if (filters.contains(event.target)) return;
    filters.classList.remove("open");
    document.getElementById("filterToggle").setAttribute("aria-expanded", "false");
});

document.getElementById("proposal").addEventListener("input", event => {
    document.getElementById("proposalCount").textContent = `${event.target.value.length}/1000`;
});

document.getElementById("resumeFile").addEventListener("change", event => {
    const file = event.target.files[0];
    const error = document.getElementById("resumeError");
    if (!file) {
        clearResumeSelection();
        return;
    }
    if (!validateResume(file)) {
        event.target.value = "";
        event.target.removeAttribute("data-valid");
        document.getElementById("resumeSelected").hidden = true;
        error.hidden = false;
        return;
    }
    error.hidden = true;
    event.target.setAttribute("data-valid", "true");
    document.getElementById("resumeName").textContent = file.name;
    document.getElementById("resumeSelected").hidden = false;
    document.getElementById("resumePickerText").textContent = "Trocar currículo";
});

document.getElementById("removeResume").addEventListener("click", clearResumeSelection);

document.getElementById("applicationForm").addEventListener("submit", event => {
    event.preventDefault();
    const id = Number(document.getElementById("applyOpportunityId").value);
    const item = opportunities.find(opportunity => opportunity.id === id);
    if (!item) return;
    const currentProject = findCompanyProject(id);
    if ((currentProject && !projectAcceptsApplications(currentProject)) || hasActiveApplication(id, currentFreelancerId)) {
        showToast("Este projeto não está aceitando uma nova candidatura.");
        return;
    }

    const resumeInput = document.getElementById("resumeFile");
    const resume = resumeInput.files[0];
    if (resume && !validateResume(resume)) {
        document.getElementById("resumeError").hidden = false;
        return;
    }

    const date = new Intl.DateTimeFormat("pt-BR").format(new Date());
    const baseApplicationId = `proposta-${item.id}-${currentFreelancerId}`;
    let applicationId = baseApplicationId;
    let applicationSuffix = 2;
    while (applications.some(application => application.applicationId === applicationId)) {
        applicationId = `${baseApplicationId}-${applicationSuffix++}`;
    }
    const exists = hasActiveApplication(item.id, currentFreelancerId);
    let submittedApplication = null;
    if (!exists) {
        submittedApplication = {
            title: item.title,
            company: item.company,
            date,
            status: "Pendente",
            statusClass: "pending",
            applicationId,
            projectId: item.id,
            freelancerId: currentFreelancerId,
            companyId: item.company === "TechNova" ? "technova" : item.company,
            projectName: item.title,
            message: document.getElementById("proposal").value.trim(),
            createdAt: new Date().toISOString()
        };
        applications.unshift(submittedApplication);
    }
    localStorage.setItem("vexa_candidaturas", JSON.stringify(applications));
    if (submittedApplication) {
        createApplicationNotification(submittedApplication);
        if (currentProject) {
            currentProject.propostas = applications.filter(application => Number(application.projectId) === Number(currentProject.id)).length;
            localStorage.setItem("vexa_projetos", JSON.stringify(projetosLocais));
        }
    }
    event.target.reset();
    clearResumeSelection();
    document.getElementById("proposalCount").textContent = "0/1000";
    renderApplications();
    showToast(resume ? "Candidatura registrada. O currículo não foi enviado ao servidor." : "Candidatura enviada com sucesso!");
});

document.getElementById("profileForm").addEventListener("submit", event => {
    event.preventDefault();
    showToast("Perfil atualizado com sucesso!");
});

document.addEventListener("submit", event => {
    const form = event.target;
    if (!form.matches?.("[data-review-form]")) return;
    event.preventDefault();
    const projectId = Number(form.dataset.projectId);
    const applicationId = form.dataset.applicationId;
    const project = projetosLocais.find(item => Number(item.id) === projectId);
    const completion = getCompletions().find(item => Number(item.projectId) === projectId && Number(item.freelancerId) === Number(currentFreelancerId) && item.status === "concluido");
    const companyId = String(project?.empresaId || "technova");
    const eligible = project && completion && normalizeText(project.status || "") === "concluido"
        && Number(project.responsavelId || project.contratado) === Number(currentFreelancerId)
        && Boolean(applicationId)
        && project.responsavelCandidaturaId === applicationId
        && completion.applicationId === applicationId
        && String(project.empresaId || "technova") === companyId;
    if (!eligible || !window.VexaReviews) { showToast("Este projeto não está elegível para avaliação."); return; }
    const result = window.VexaReviews.submit({
        projectId, applicationId, companyId, freelancerId: Number(currentFreelancerId),
        reviewerType: "freelancer", reviewerId: currentFreelancerId, reviewerName: currentFreelancerName,
        targetType: "company", targetId: companyId, targetName: completion.company || "TechNova",
        rating: form.elements.rating.value, comment: form.elements.comment.value, projectName: project.nome
    });
    showToast(result.ok ? "Avaliação enviada." : result.reason === "duplicate" ? "Esta avaliação já foi enviada." : "Selecione uma nota de 1 a 5.");
    if (result.ok) { renderCompletedProjects(); }
});

function detailOfferIcon(name) {
    const paths = {
        wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 10h5v5h-5a2.5 2.5 0 0 1 0-5Z"/>',
        work: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 7V5h8v2M3 12h18M10 12v2h4v-2"/>',
        contract: '<path d="M7 3h10v18H7zM10 7h4M10 11h4M10 15h4"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
        benefit: '<path d="M12 21v-9M12 12c-4 0-7-2-7-6 4 0 7 2 7 6ZM12 12c4 0 7-2 7-6-4 0-7 2-7 6ZM8 21h8"/>',
        continuity: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v8h-8"/>'
    };
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.contract}</svg>`;
}

function clearResumeSelection() {
    const input = document.getElementById("resumeFile");
    input.value = "";
    input.removeAttribute("data-valid");
    document.getElementById("resumeSelected").hidden = true;
    document.getElementById("resumePickerText").textContent = "Selecionar currículo";
    document.getElementById("resumeError").hidden = true;
}

function validateResume(file) {
    if (!file) return true;
    const extension = file.name.split(".").pop().toLowerCase();
    return ["pdf", "doc", "docx"].includes(extension);
}

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        if (link.dataset.view === "explore" && selectedOpportunityId !== null) returnToProjects();
        else showView(link.dataset.view);
    });
});

document.querySelector(".brand").addEventListener("click", event => {
    event.preventDefault();
    if (selectedOpportunityId !== null) returnToProjects();
    else {
        showView("explore");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
});

document.querySelectorAll(".category-card").forEach(card => {
    card.addEventListener("click", () => {
        document.querySelectorAll(".category-card").forEach(item => item.classList.remove("active"));
        card.classList.add("active");
        document.querySelectorAll(".category-card").forEach(item => item.setAttribute("aria-pressed", String(item === card)));
        activeCategory = card.dataset.category;
        renderProjects();
    });
});

document.querySelectorAll('input[name="type"], input[name="mode"]').forEach(input => input.addEventListener("change", renderProjects));
document.getElementById("heroSearch").addEventListener("input", renderProjects);
document.getElementById("sortFilter").addEventListener("change", renderProjects);

document.getElementById("budgetRange").addEventListener("input", event => {
    document.getElementById("budgetLabel").textContent = `R$ ${Number(event.target.value).toLocaleString("pt-BR")}${Number(event.target.value) >= 20000 ? "+" : ""}`;
    renderProjects();
});

const currentFreelancerId = 1;
const currentFreelancerName = "Mariana Costa";
const chatStorageKey = "vexa_mensagens";
let currentConversationKey = null;
let freelancerUnreadIds = new Set(JSON.parse(localStorage.getItem("vexa_mensagens_lidas_freelancer") || "[]"));
let viewBeforeMessages = "explore";

function getChatData() {
    try {
        const data = JSON.parse(localStorage.getItem(chatStorageKey) || "{}");
        return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch {
        return {};
    }
}

function saveChatData(data) {
    localStorage.setItem(chatStorageKey, JSON.stringify(data));
}

function projectConversationKey(projectId, applicationId = null) {
    return `freelancer:${currentFreelancerId}:project:${projectId || "sem-projeto"}:application:${applicationId || projectId || "sem-candidatura"}`;
}

function normalizeChatMessage(message) {
    if (typeof message === "string") {
        return { texto: message, enviada: false, remetente: "empresa", timestamp: "" };
    }
    const sender = message.senderId === `freelancer:${currentFreelancerId}`
        ? "freelancer"
        : message.senderId === "empresa:technova"
            ? "empresa"
            : message.remetente || message.sender || (message.enviada === false ? "empresa" : "freelancer");
    return {
        texto: message.texto || message.text || "",
        enviada: sender === "freelancer" ? true : (message.enviada === true),
        remetente: sender,
        senderId: message.senderId || (sender === "freelancer" ? `freelancer:${currentFreelancerId}` : "empresa:technova"),
        destinatario: message.destinatario || (sender === "freelancer" ? "empresa" : `freelancer:${currentFreelancerId}`),
        timestamp: message.timestamp || message.horario || "",
        freelancerId: message.freelancerId || message.freelancer || null,
        projectId: message.projectId || message.projetoId || null,
        applicationId: message.applicationId || message.candidaturaId || null,
        company: message.company || message.empresa || "",
        projectName: message.projectName || message.nomeProjeto || ""
    };
}

function getFreelancerApplications() {
    return applications.map((application, index) => ({
        applicationId: application.applicationId || `application-${index + 1}`,
        projectId: application.projectId || null,
        title: application.title,
        company: application.company,
        projectName: application.projectName || application.title,
        date: application.date
    }));
}

function getCompanyName() {
    return "TechNova";
}

function getConversationRecords() {
    const data = getChatData();
    const records = [];
    const hasComposedConversation = Object.keys(data).some(key => key.startsWith(`freelancer:${currentFreelancerId}:`));

    Object.keys(data).forEach(key => {
        if (key === String(currentFreelancerId) && hasComposedConversation) return;
        let value = data[key];
        if (!Array.isArray(value)) return;

        const normalized = value.map(normalizeChatMessage).filter(message => message.texto);
        if (!normalized.length) return;

        let freelancerId = null;
        let projectId = null;
        let applicationId = null;

        if (/^project:/i.test(key)) {
            const parts = key.split(":");
            projectId = parts[1] || null;
            applicationId = parts[3] || null;
            const assigned = normalized.find(message => message.freelancerId);
            freelancerId = assigned?.freelancerId || currentFreelancerId;
        } else if (/^freelancer:/i.test(key)) {
            const parts = key.split(":");
            freelancerId = Number(parts[1]) || null;
            const projectIndex = parts.indexOf("project");
            projectId = projectIndex >= 0 ? parts[projectIndex + 1] : null;
            const applicationIndex = parts.indexOf("application");
            applicationId = applicationIndex >= 0 ? parts.slice(applicationIndex + 1).join(":") : null;
        } else {
            freelancerId = Number(key);
        }

        if (freelancerId !== currentFreelancerId) return;

        const first = normalized.find(message => message.projectId) || normalized.find(message => message.applicationId);
        projectId = projectId || first?.projectId || null;
        applicationId = applicationId || first?.applicationId || null;

        const projectMatch = projectId
            ? opportunities.find(item => String(item.id) === String(projectId))
            : null;
        const applicationMatch = getFreelancerApplications().find(item =>
            (applicationId && String(item.applicationId) === String(applicationId)) ||
            (projectId && String(item.projectId) === String(projectId))
        );

        records.push({
            key,
            freelancerId,
            projectId,
            applicationId,
            company: normalized.find(message => message.company)?.company || getCompanyName(),
            projectName: projectMatch?.title || applicationMatch?.projectName || applicationMatch?.title || "Projeto relacionado",
            messages: normalized
        });
    });

    return records.sort((a, b) => {
        const lastA = a.messages[a.messages.length - 1]?.timestamp || "";
        const lastB = b.messages[b.messages.length - 1]?.timestamp || "";
        return String(lastB).localeCompare(String(lastA));
    });
}

function saveFreelancerUnread() {
    localStorage.setItem("vexa_mensagens_lidas_freelancer", JSON.stringify([...freelancerUnreadIds]));
}

function updateFreelancerUnreadIndicator() {
    const button = document.getElementById("freelancerMessagesFab");
    if (!button) return;
    const dot = document.getElementById("freelancerMessagesDot");
    if (!dot) return;
    dot.hidden = freelancerUnreadIds.size === 0;
    button.setAttribute("aria-label", freelancerUnreadIds.size
        ? `Abrir mensagens, ${freelancerUnreadIds.size} conversa(s) com novidades`
        : "Abrir mensagens");
}

function markConversationUnread(records) {
    const unread = new Set();
    records.forEach(record => {
        const last = record.messages[record.messages.length - 1];
        if (last && (last.remetente === "empresa" || last.enviada === false) && last.remetente !== "freelancer") {
            const readKey = `freelancer:${currentFreelancerId}:${record.key}`;
            if (!freelancerUnreadIds.has(readKey) && currentConversationKey !== record.key) unread.add(readKey);
        }
    });
    freelancerUnreadIds = unread;
    saveFreelancerUnread();
    updateFreelancerUnreadIndicator();
}

function renderFreelancerConversationList() {
    const container = document.getElementById("freelancerConversationList");
    if (!container) return;
    const records = getConversationRecords();

    records.forEach(record => {
        const last = record.messages[record.messages.length - 1];
        if (last && last.remetente !== "freelancer" && last.enviada !== true && currentConversationKey !== record.key) {
            freelancerUnreadIds.add(`freelancer:${currentFreelancerId}:${record.key}`);
        }
    });
    saveFreelancerUnread();
    updateFreelancerUnreadIndicator();

    if (!records.length) {
        container.innerHTML = `<div class="freelancer-messages-empty"><h3>Nenhuma conversa</h3><p>Você ainda não possui mensagens de empresas.</p></div>`;
        return;
    }

    container.innerHTML = records.map(record => {
        const last = record.messages[record.messages.length - 1];
        const unread = freelancerUnreadIds.has(`freelancer:${currentFreelancerId}:${record.key}`);
        const initials = (record.company || "Empresa").split(/\s+/).map(word => word[0]).join("").slice(0, 2).toUpperCase();
        const time = last?.timestamp ? formatChatTime(last.timestamp) : "";
        return `<button type="button" class="freelancer-conversation-item${currentConversationKey === record.key ? " active" : ""}" data-conversation-key="${encodeURIComponent(record.key)}">
            <span class="freelancer-conversation-avatar">${escapeFreelancerText(initials || "EM")}</span>
            <span class="freelancer-conversation-copy">
                <strong>${escapeFreelancerText(record.company)}</strong>
                <span>${escapeFreelancerText(record.projectName)}</span>
                <p>${escapeFreelancerText(last?.texto || "Nova conversa")}</p>
            </span>
            <span>${unread ? `<b class="freelancer-unread" aria-label="Mensagens não lidas">1</b>` : ""}${time ? `<small>${escapeFreelancerText(time)}</small>` : ""}</span>
        </button>`;
    }).join("");
}

function escapeFreelancerText(value) {
    const element = document.createElement("span");
    element.textContent = String(value ?? "");
    return element.innerHTML;
}

function formatChatTime(timestamp) {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return "";
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
}

function openFreelancerConversation(encodedKey) {
    const key = decodeURIComponent(encodedKey);
    const record = getConversationRecords().find(item => item.key === key);
    if (!record) return;

    currentConversationKey = key;
    const notifications = getNotifications();
    let notificationsChanged = false;
    notifications.forEach(notification => {
        if (notification.recipient === "freelancer:1" && notification.conversationKey === key && !notification.read) {
            notification.read = true;
            notificationsChanged = true;
        }
    });
    if (notificationsChanged) {
        saveNotifications(notifications);
        renderFreelancerNotifications();
    }
    const readKey = `freelancer:${currentFreelancerId}:${key}`;
    freelancerUnreadIds.delete(readKey);
    saveFreelancerUnread();
    updateFreelancerUnreadIndicator();

    const layout = document.querySelector(".freelancer-messages-layout");
    if (layout) layout.classList.add("chat-open");
    document.getElementById("freelancerChatEmpty").hidden = true;
    document.getElementById("freelancerChatConversation").hidden = false;
    document.getElementById("freelancerChatCompany").textContent = record.company;
    document.getElementById("freelancerChatProject").textContent = record.projectName;
    document.getElementById("freelancerChatApplication").textContent = record.applicationId ? `· Candidatura ${record.applicationId}` : "";
    renderFreelancerMessages(record);
    renderFreelancerConversationList();
}

function renderFreelancerMessages(record) {
    const list = document.getElementById("freelancerMessageList");
    if (!list) return;
    list.innerHTML = record.messages.map(message => {
        const sent = message.senderId === `freelancer:${currentFreelancerId}` || message.remetente === "freelancer";
        const time = formatChatTime(message.timestamp);
        return `<div class="freelancer-message ${sent ? "sent" : "received"}">
            <span>${escapeFreelancerText(message.texto)}</span>
            ${time ? `<small class="freelancer-message-time">${escapeFreelancerText(time)}</small>` : ""}
        </div>`;
    }).join("");
    list.scrollTop = list.scrollHeight;
}

function showFreelancerMessages() {
    const activeViewId = document.querySelector(".view.active")?.id;
    const activeView = activeViewId === "projectDetailsView"
        ? "details"
        : activeViewId?.replace("View", "") || document.querySelector(".nav-link.active")?.dataset.view;
    if (activeView && activeView !== "messages") viewBeforeMessages = activeView === "projectDetails" ? "details" : activeView;
    showView("messages");
    document.getElementById("freelancerMessagesFab")?.setAttribute("aria-expanded", "true");
    renderFreelancerConversationList();
}

function closeFreelancerMessages() {
    const returnView = viewBeforeMessages || "explore";
    currentConversationKey = null;
    document.querySelector(".freelancer-messages-layout")?.classList.remove("chat-open");
    document.getElementById("freelancerChatEmpty").hidden = false;
    document.getElementById("freelancerChatConversation").hidden = true;
    document.getElementById("freelancerMessagesFab")?.setAttribute("aria-expanded", "false");
    showView(returnView);
    renderFreelancerConversationList();
}

document.getElementById("freelancerMessagesFab")?.addEventListener("click", showFreelancerMessages);
document.getElementById("closeFreelancerMessages")?.addEventListener("click", closeFreelancerMessages);

document.getElementById("freelancerConversationList")?.addEventListener("click", event => {
    const item = event.target.closest("[data-conversation-key]");
    if (item) openFreelancerConversation(item.dataset.conversationKey);
});

document.getElementById("backToConversationList")?.addEventListener("click", () => {
    currentConversationKey = null;
    document.querySelector(".freelancer-messages-layout")?.classList.remove("chat-open");
    document.getElementById("freelancerChatEmpty").hidden = false;
    document.getElementById("freelancerChatConversation").hidden = true;
    renderFreelancerConversationList();
});

document.getElementById("freelancerMessageForm")?.addEventListener("submit", event => {
    event.preventDefault();
    sendFreelancerMessage();
});

document.getElementById("freelancerMessageInput")?.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendFreelancerMessage();
    }
});

function sendFreelancerMessage() {
    const input = document.getElementById("freelancerMessageInput");
    const text = input?.value.trim();
    if (!text || !currentConversationKey) return;

    const data = getChatData();
    const record = getConversationRecords().find(item => item.key === currentConversationKey);
    if (!record) return;

    const legacyKey = record.key;
    if (!Array.isArray(data[legacyKey])) data[legacyKey] = [];
    data[legacyKey].push({
        texto: text,
        enviada: true,
        remetente: "freelancer",
        senderId: `freelancer:${currentFreelancerId}`,
        destinatario: "empresa:technova",
        freelancerId: currentFreelancerId,
        projectId: record.projectId,
        applicationId: record.applicationId,
        timestamp: new Date().toISOString(),
        company: record.company,
        projectName: record.projectName
    });
    saveChatData(data);
    input.value = "";

    const updated = getConversationRecords().find(item => item.key === legacyKey);
    if (updated) renderFreelancerMessages(updated);
    renderFreelancerConversationList();
}

window.addEventListener("storage", event => {
    if (event.key === "vexa_candidaturas" || event.key === "vexa_projetos") syncFreelancerApplicationsFromStorage();
    if (event.key === "vexa_notificacoes") renderFreelancerNotifications();
    if (event.key === "vexa_avaliacoes") {
        renderCompletedProjects();
        renderFreelancerRatings();
        renderFreelancerNotifications();
    }
    if (event.key === chatStorageKey && document.getElementById("messagesView")?.classList.contains("active")) {
        renderFreelancerConversationList();
        if (currentConversationKey) {
            const record = getConversationRecords().find(item => item.key === currentConversationKey);
            if (record) renderFreelancerMessages(record);
        }
    }
    if (event.key === chatStorageKey) updateFreelancerUnreadIndicator();
});

window.addEventListener("vexa:ratings-updated", () => {
    renderCompletedProjects();
    renderFreelancerRatings();
});

window.addEventListener("pageshow", () => {
    syncFreelancerApplicationsFromStorage();
    renderFreelancerConversationList();
    syncFreelancerNotifications();
    renderFreelancerNotifications();
});

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) renderFreelancerConversationList();
});

activeCategory = "";
document.querySelectorAll(".category-card").forEach(card => {
    card.classList.toggle("active", card.dataset.category === "");
    card.setAttribute("aria-pressed", String(card.dataset.category === ""));
});
document.querySelectorAll('.filters input[type="checkbox"]').forEach(input => input.checked = false);
const heroSearch = document.getElementById("heroSearch");
if (heroSearch) heroSearch.value = "";
const budgetRange = document.getElementById("budgetRange");
if (budgetRange) budgetRange.value = budgetRange.max;
const budgetLabel = document.getElementById("budgetLabel");
if (budgetLabel) budgetLabel.textContent = `R$ ${Number(budgetRange?.max || 20000).toLocaleString("pt-BR")}+`;
const sortFilter = document.getElementById("sortFilter");
if (sortFilter) sortFilter.value = "recent";
renderProjects();
renderApplications();
updateFreelancerUnreadIndicator();
document.getElementById("backToProjects").addEventListener("click", returnToProjects);

const portfolioStorageKey = "vexa_portfolio_freelancer_1";
const notificationStorageKey = "vexa_notificacoes";
const completionStorageKey = "vexa_conclusoes";

function getPortfolio() {
    return { ...vexaLoadPortfolio(1), nome: "Mariana Costa" };
}
function savePortfolio(portfolio) {
    portfolio.nome = "Mariana Costa";
    localStorage.setItem(portfolioStorageKey, JSON.stringify(portfolio));
}

function openPortfolioDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("vexa_portfolio", 1);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains("curriculos")) db.createObjectStore("curriculos", { keyPath: "freelancerId" });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function savePortfolioResume(file) {
    const db = await openPortfolioDatabase();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("curriculos", "readwrite");
        transaction.objectStore("curriculos").put({ freelancerId: 1, name: file.name, type: file.type, size: file.size, blob: file, updatedAt: new Date().toISOString() });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
}

async function getPortfolioResume() {
    const db = await openPortfolioDatabase();
    return new Promise((resolve, reject) => {
        const request = db.transaction("curriculos", "readonly").objectStore("curriculos").get(1);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
    });
}

async function removePortfolioResume() {
    const db = await openPortfolioDatabase();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("curriculos", "readwrite");
        transaction.objectStore("curriculos").delete(1);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
}

function escapePortfolioText(value) {
    const element = document.createElement("span");
    element.textContent = String(value ?? "");
    return element.innerHTML;
}

function renderPortfolioList(containerId, items, formatter, emptyText) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = items.length
        ? items.map((item, index) => `<article class="portfolio-item">${formatter(item)}<div class="portfolio-item-actions"><button type="button" data-remove-portfolio-item="${containerId}" data-item-index="${index}">Remover</button></div></article>`).join("")
        : `<p class="portfolio-empty">${escapePortfolioText(emptyText)}</p>`;
}

function renderPortfolio() {
    const portfolio = getPortfolio();
    document.getElementById("portfolioName").textContent = portfolio.nome;
    document.getElementById("portfolioProfession").textContent = portfolio.profissao;
    document.getElementById("portfolioLocation").textContent = portfolio.localizacao;
    document.getElementById("portfolioHeadline").textContent = portfolio.headline;
    document.getElementById("portfolioAvatar").textContent = portfolio.nome.split(/\s+/).map(word => word[0]).join("").slice(0, 2).toUpperCase();
    document.getElementById("portfolioAbout").textContent = portfolio.sobre;
    document.getElementById("portfolioSkills").innerHTML = portfolio.skills.map(skill => `<span>${escapePortfolioText(skill)}</span>`).join("");

    renderPortfolioList("portfolioExperiences", portfolio.experiencias, item => `<strong>${escapePortfolioText(item.cargo)}</strong><p>${escapePortfolioText(item.empresa)} · ${escapePortfolioText(item.inicio)}${item.atual ? " — Atual" : ` — ${escapePortfolioText(item.fim)}`}</p><p>${escapePortfolioText(item.descricao)}</p>`, "Nenhuma experiência adicionada.");
    renderPortfolioList("portfolioExternalProjects", portfolio.projetosExternos, item => `<strong>${escapePortfolioText(item.titulo)}</strong><p>${escapePortfolioText(item.descricao)}</p><p>${escapePortfolioText(item.tecnologias)}</p>${item.link ? `<a href="${escapePortfolioText(item.link)}" target="_blank" rel="noopener">Ver projeto externo</a>` : ""}`, "Nenhum projeto externo adicionado.");
    renderPortfolioList("portfolioEducation", portfolio.formacao, item => `<strong>${escapePortfolioText(item.curso)}</strong><p>${escapePortfolioText(item.instituicao)} · ${escapePortfolioText(item.nivel)}</p><p>${escapePortfolioText(item.inicio)} — ${escapePortfolioText(item.fim)}</p>`, "Nenhuma formação adicionada.");
    renderPortfolioList("portfolioCourses", portfolio.cursos, item => `<strong>${escapePortfolioText(item.nome)}</strong><p>${escapePortfolioText(item.instituicao)} · ${escapePortfolioText(item.data)}</p>${item.link ? `<a href="${escapePortfolioText(item.link)}" target="_blank" rel="noopener">Certificação</a>` : ""}`, "Nenhum curso ou certificação adicionada.");

    renderCompletedProjects();
    renderPortfolioResume();
}

async function renderPortfolioResume() {
    const container = document.getElementById("portfolioResume");
    if (!container) return;
    try {
        const resume = await getPortfolioResume();
        container.innerHTML = resume
            ? `<span>${escapePortfolioText(resume.name)}</span><button type="button" id="downloadPortfolioResume">Baixar</button><button type="button" id="removePortfolioResume">Remover</button>`
            : `<p class="portfolio-empty">Nenhum currículo anexado.</p>`;
        if (resume) {
            document.getElementById("downloadPortfolioResume")?.addEventListener("click", () => {
                const url = URL.createObjectURL(resume.blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = resume.name;
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            });
            document.getElementById("removePortfolioResume")?.addEventListener("click", async () => {
                await removePortfolioResume();
                renderPortfolioResume();
                showToast("Currículo removido.");
            });
        }
    } catch {
        container.innerHTML = `<p class="portfolio-empty">Currículo indisponível neste navegador.</p>`;
    }
}

function getCompletions() {
    try {
        const data = JSON.parse(localStorage.getItem(completionStorageKey) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function renderCompletedProjects() {
    const container = document.getElementById("portfolioCompletedProjects");
    if (!container) return;
    const completions = getCompletions().filter(item => Number(item.freelancerId) === Number(currentFreelancerId) && item.status === "concluido");
    container.innerHTML = completions.length
        ? completions.map(item => {
            const project = projetosLocais.find(value => Number(value.id) === Number(item.projectId));
            const companyId = String(project?.empresaId || "technova");
            const eligible = project && normalizeText(project.status || "") === "concluido"
                && Number(project.responsavelId || project.contratado) === Number(currentFreelancerId)
                && Boolean(item.applicationId)
                && project.responsavelCandidaturaId === item.applicationId;
            const evaluation = eligible ? window.VexaReviews?.formHtml({ projectId: item.projectId, applicationId: item.applicationId, reviewerType: "freelancer", reviewerId: currentFreelancerId, reviewerName: currentFreelancerName, targetType: "company", targetId: companyId, targetName: item.company || "Empresa" }) : "";
            return `<article class="portfolio-item"><strong>${escapePortfolioText(item.projectName)}</strong><p>${escapePortfolioText(item.company || "Empresa")}${item.category ? ` · ${escapePortfolioText(item.category)}` : ""}</p><p>${escapePortfolioText(item.description || "")}</p><p>Concluído em ${escapePortfolioText(item.completedAt || "")}</p>${item.budget ? `<p>${escapePortfolioText(item.budget)}</p>` : ""}${evaluation ? `<div class="completed-project-rating">${evaluation}</div>` : ""}</article>`;
        }).join("")
        : `<p class="portfolio-empty">Nenhum projeto concluído registrado na plataforma.</p>`;
}

function renderFreelancerRatings() {
    const container = document.getElementById("freelancerRatingsContent");
    if (container) container.innerHTML = window.VexaReviews?.summaryHtml("freelancer", currentFreelancerId) || '<p class="rating-empty">Ainda não possui avaliações.</p>';
}

function showPortfolioEditor(section) {
    const portfolio = getPortfolio();

    if (section === "sobre") {
        const value = prompt("Sobre mim", portfolio.sobre || "");
        if (value !== null) {
            portfolio.sobre = value.trim();
            savePortfolio(portfolio);
            renderPortfolio();
        }
        return;
    }

    if (section === "experiencias") {
        const cargo = prompt("Cargo");
        if (!cargo) return;
        const empresa = prompt("Empresa") || "";
        const descricao = prompt("Descrição das atividades") || "";
        const inicio = prompt("Data de início") || "";
        const atual = confirm("Você ainda trabalha neste local?");
        const fim = atual ? "" : (prompt("Data de término") || "");
        portfolio.experiencias.push({ cargo, empresa, descricao, inicio, fim, atual });
        savePortfolio(portfolio);
        renderPortfolio();
        return;
    }

    if (section === "projetosExternos") {
        const titulo = prompt("Título do projeto externo");
        if (!titulo) return;
        portfolio.projetosExternos.push({
            titulo,
            descricao: prompt("Descrição") || "",
            tecnologias: prompt("Tecnologias e habilidades") || "",
            link: prompt("Link externo") || ""
        });
        savePortfolio(portfolio);
        renderPortfolio();
        return;
    }

    if (section === "formacao") {
        const curso = prompt("Curso");
        if (!curso) return;
        portfolio.formacao.push({ curso, instituicao: prompt("Instituição") || "", nivel: prompt("Nível de formação") || "", inicio: prompt("Início") || "", fim: prompt("Término") || "" });
        savePortfolio(portfolio);
        renderPortfolio();
        return;
    }

    if (section === "cursos") {
        const nome = prompt("Nome do curso ou certificação");
        if (!nome) return;
        portfolio.cursos.push({ nome, instituicao: prompt("Instituição emissora") || "", data: prompt("Data de conclusão") || "", link: prompt("Link ou código") || "" });
        savePortfolio(portfolio);
        renderPortfolio();
    }
}

document.getElementById("editPortfolioPresentation")?.addEventListener("click", () => {
    const portfolio = getPortfolio();
    const nome = prompt("Nome completo", portfolio.nome);
    if (nome === null) return;
    portfolio.nome = nome.trim() || portfolio.nome;
    portfolio.profissao = prompt("Profissão", portfolio.profissao) ?? portfolio.profissao;
    portfolio.localizacao = prompt("Localização", portfolio.localizacao) ?? portfolio.localizacao;
    portfolio.headline = prompt("Apresentação profissional", portfolio.headline) ?? portfolio.headline;
    const skills = prompt("Habilidades principais, separadas por vírgula", portfolio.skills.join(", "));
    if (skills !== null) portfolio.skills = skills.split(",").map(item => item.trim()).filter(Boolean);
    savePortfolio(portfolio);
    renderPortfolio();
});

document.querySelectorAll("[data-edit-section]").forEach(button => button.addEventListener("click", () => showPortfolioEditor(button.dataset.editSection)));
document.querySelectorAll("[data-add-section]").forEach(button => button.addEventListener("click", () => showPortfolioEditor(button.dataset.addSection)));

document.addEventListener("click", event => {
    const removeButton = event.target.closest("[data-remove-portfolio-item]");
    if (!removeButton) return;
    const portfolio = getPortfolio();
    const index = Number(removeButton.dataset.itemIndex);
    const map = {
        portfolioExperiences: "experiencias",
        portfolioExternalProjects: "projetosExternos",
        portfolioEducation: "formacao",
        portfolioCourses: "cursos"
    };
    const field = map[removeButton.dataset.removePortfolioItem];
    if (field && Array.isArray(portfolio[field])) {
        portfolio[field].splice(index, 1);
        savePortfolio(portfolio);
        renderPortfolio();
    }
});

document.getElementById("portfolioResumeSelect")?.addEventListener("click", () => document.getElementById("portfolioResumeFile").click());
document.getElementById("portfolioResumeFile")?.addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    const extension = file.name.split(".").pop().toLowerCase();
    if (!["pdf", "doc", "docx"].includes(extension)) {
        showToast("Selecione um arquivo PDF, DOC ou DOCX.");
        event.target.value = "";
        return;
    }
    try {
        await savePortfolioResume(file);
        renderPortfolioResume();
        showToast("Currículo salvo localmente.");
    } catch {
        showToast("Não foi possível armazenar o currículo neste navegador.");
    }
});

document.getElementById("freelancerAvatarButton")?.addEventListener("click", () => showView("profile"));

function getNotifications() {
    try {
        const data = JSON.parse(localStorage.getItem(notificationStorageKey) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveNotifications(notifications) {
    localStorage.setItem(notificationStorageKey, JSON.stringify(notifications));
}

function createMessageNotification(message, conversationKey, recipient) {
    const notifications = getNotifications();
    const notificationId = message.notificationId || `message-${recipient}-${conversationKey}-${message.timestamp || ""}-${message.texto}`;
    if (notifications.some(item => item.id === notificationId)) return;
    notifications.unshift({
        id: notificationId,
        recipient,
        sender: message.remetente === "freelancer" ? "Mariana Costa" : (message.company || "Empresa"),
        projectId: message.projectId,
        applicationId: message.applicationId,
        conversationKey,
        preview: message.texto,
        timestamp: message.timestamp || new Date().toISOString(),
        read: false
    });
    saveNotifications(notifications);
}

function createApplicationNotification(application) {
    if (application.company !== "TechNova") return;
    const notifications = getNotifications();
    const notificationId = `application-${application.applicationId}`;
    if (notifications.some(item => item.id === notificationId)) return;
    notifications.unshift({
        id: notificationId,
        type: "application",
        recipient: "empresa",
        sender: currentFreelancerName,
        freelancerId: currentFreelancerId,
        projectId: application.projectId,
        projectName: application.projectName || application.title,
        applicationId: application.applicationId,
        preview: `Enviou uma nova candidatura para ${application.projectName || application.title}.`,
        timestamp: application.createdAt || new Date().toISOString(),
        read: false
    });
    saveNotifications(notifications);
}

function syncFreelancerNotifications() {
    const records = getConversationRecords();
    records.forEach(record => {
        record.messages.forEach(message => {
            if (message.remetente === "empresa") {
                createMessageNotification(message, record.key, "freelancer:1");
            }
        });
    });
}

function renderFreelancerNotifications() {
    const list = document.getElementById("freelancerNotificationList");
    if (!list) return;
    const notifications = getNotifications().filter(item => item.recipient === "freelancer:1");
    list.innerHTML = notifications.length
        ? notifications.map(item => `<button type="button" class="freelancer-notification-item${item.read ? " read" : " unread"}" data-notification-id="${escapeFreelancerText(item.id)}"><strong>${escapeFreelancerText(item.sender)}</strong><p>${escapeFreelancerText(item.preview)}</p>${item.projectName ? `<small>${escapeFreelancerText(item.projectName)} · </small>` : ""}${item.status ? `<small>${escapeFreelancerText(item.status)} · </small>` : ""}<small>${escapeFreelancerText(item.timestamp ? new Date(item.timestamp).toLocaleString("pt-BR") : "")}</small></button>`).join("")
        : `<p class="freelancer-messages-empty">Nenhuma notificação.</p>`;

    const unreadCount = notifications.filter(item => !item.read).length;
    const dot = document.getElementById("freelancerNotificationDot");
    if (dot) dot.hidden = unreadCount === 0;
}

document.getElementById("freelancerNotificationButton")?.addEventListener("click", () => {
    const panel = document.getElementById("freelancerNotificationPanel");
    const button = document.getElementById("freelancerNotificationButton");
    if (!panel || !button) return;
    const expanded = panel.hidden;
    panel.hidden = !expanded;
    button.setAttribute("aria-expanded", String(expanded));
    syncFreelancerNotifications();
    updateFreelancerUnreadIndicator();
    renderFreelancerNotifications();
});

document.getElementById("freelancerNotificationList")?.addEventListener("click", event => {
    const item = event.target.closest("[data-notification-id]");
    if (!item) return;
    const notifications = getNotifications();
    const notification = notifications.find(value => value.id === item.dataset.notificationId);
    if (!notification) return;
    document.getElementById("freelancerNotificationPanel").hidden = true;
    document.getElementById("freelancerNotificationButton")?.setAttribute("aria-expanded", "false");
    notification.read = true;
    saveNotifications(notifications);
    if (notification.type === "rating-received") {
        showView("profile");
        renderFreelancerRatings();
        requestAnimationFrame(() => document.getElementById(`rating-review-${notification.ratingId}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
        renderFreelancerNotifications();
        return;
    }
    if (notification.type === "application-status") {
        syncFreelancerApplicationsFromStorage();
        showView("applications");
        const target = applications.find(application => application.applicationId === notification.applicationId);
        requestAnimationFrame(() => {
            const row = target && document.getElementById(`freelancer-application-${target.applicationId}`);
            if (row) {
                row.scrollIntoView({ behavior: "smooth", block: "center" });
                window.clearTimeout(row.applicationHighlightTimer);
                row.classList.remove("application-updated");
                void row.offsetWidth;
                row.classList.add("application-updated");
                row.applicationHighlightTimer = window.setTimeout(() => row.classList.remove("application-updated"), 4500);
            }
        });
        renderFreelancerNotifications();
        return;
    }
    if (notification.type === "project-status") {
        syncFreelancerApplicationsFromStorage();
        if (notification.status === "Reaberto") {
            showView("explore");
            renderProjects();
            const opportunity = opportunities.find(item => Number(item.id) === Number(notification.projectId));
            if (opportunity) openDetails(Number(notification.projectId));
            renderFreelancerNotifications();
            return;
        }
        showView("applications");
        renderFreelancerProjects();
        requestAnimationFrame(() => document.getElementById(`freelancer-project-${Number(notification.projectId)}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
        renderFreelancerNotifications();
        return;
    }
    showFreelancerMessages();
    openFreelancerConversation(encodeURIComponent(notification.conversationKey));
    renderFreelancerNotifications();
});

document.getElementById("clearFreelancerNotifications")?.addEventListener("click", () => {
    const notifications = getNotifications().filter(item => item.recipient !== "freelancer:1");
    saveNotifications(notifications);
    renderFreelancerNotifications();
});
