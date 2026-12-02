/* ==================================================
   VEXA BUSINESS — JAVASCRIPT
   ================================================== */


/* ==================================================
   01. ELEMENTOS PRINCIPAIS
   ================================================== */

const workspace = document.getElementById("workspace");

const navigation = document.querySelectorAll(".nav-link");

const chatWindow = document.getElementById("chat-window");

const chatToggle = document.getElementById("chat-toggle");

const chatContent = document.getElementById("chat-content");

const chatConversationList = document.getElementById("chat-conversation-list");

const closeChat = document.getElementById("close-chat");

const profileAvatar = document.querySelector(".profile-avatar");

let candidaturaPortfolioReturn = null;
let editingProjectId = null;



/* ==================================================
   02. ARMAZENAMENTO LOCAL
   ================================================== */

function carregarDados(chave, padrao) {

    try {

        const dados = localStorage.getItem(chave);

        return dados ? JSON.parse(dados) : padrao;

    } catch {

        return padrao;

    }

}


function salvarDados() {

    try {

        localStorage.setItem(
            "vexa_projetos",
            JSON.stringify(projetos)
        );

        localStorage.setItem(
            "vexa_empresa",
            JSON.stringify(empresa)
        );

        localStorage.setItem(
            "vexa_mensagens",
            JSON.stringify(mensagens)
        );

    } catch (erro) {

        console.warn("Não foi possível salvar os dados.", erro);

    }

}



/* ==================================================
   03. DADOS DA EMPRESA
   ================================================== */

let empresa = carregarDados("vexa_empresa", {

    nome: "TechNova",

    email: "",

    segmento: "",

    descricao: ""

});

// Identidade fixa da demonstração. Mantém os demais dados empresariais já salvos.
if (!empresa || typeof empresa !== "object") empresa = {};
empresa.nome = "TechNova";
localStorage.setItem("vexa_empresa", JSON.stringify(empresa));



/* ==================================================
   04. PROJETOS DEMONSTRATIVOS
   ================================================== */

let projetos = carregarDados("vexa_projetos", [

    {
        id: 1,
        nome: "Identidade visual",
        categoria: "Design & Branding",
        descricao: "Desenvolvimento de uma identidade visual moderna para nossa empresa.",
        propostas: 8,
        status: "Ativo",
        icone: "diamond"
    },

    {
        id: 2,
        nome: "Website institucional",
        categoria: "Desenvolvimento",
        descricao: "Criação de um website institucional moderno e responsivo.",
        propostas: 4,
        status: "Ativo",
        icone: "code-2"
    },

    {
        id: 3,
        nome: "Estratégia de conteúdo",
        categoria: "Marketing digital",
        descricao: "Planejamento estratégico de conteúdo para redes sociais.",
        propostas: 3,
        status: "Em análise",
        icone: "chart-no-axes-column"
    }

]);



// Atualiza propostas recebidas de projetos publicados neste protótipo.
const statusProjetoValidos = ["Aberto para candidaturas", "Em sele\u00e7\u00e3o", "Em andamento", "Conclu\u00eddo", "Cancelado"];
function statusProjetoCanonico(projeto) {
    const status = normalizarTexto(projeto.status || "");
    if (status.includes("cancel")) return "Cancelado";
    if (status.includes("conclu")) return "Conclu\u00eddo";
    if (status.includes("andamento")) return "Em andamento";
    if (status.includes("selec") || status.includes("analise")) return "Em sele\u00e7\u00e3o";
    if (status.includes("aberto") || status === "ativo" || !status) return "Aberto para candidaturas";
    return "Aberto para candidaturas";
}

let projetosMigrados = false;
const candidaturasExistentes = carregarDados("vexa_candidaturas", []);
for (const projeto of projetos) {
    const previousStatus = projeto.status;
    const previousCompanyId = projeto.empresaId;
    const canonicalStatus = statusProjetoCanonico(projeto);
    if (projeto.contratado && !["Conclu\u00eddo", "Cancelado"].includes(canonicalStatus)) {
        projeto.responsavelId = Number(projeto.responsavelId || projeto.contratado);
        projeto.status = "Em andamento";
        if (!projeto.responsavelCandidaturaId) {
            const linked = candidaturasExistentes.find(item => Number(item.projectId) === Number(projeto.id) && Number(item.freelancerId) === Number(projeto.responsavelId));
            projeto.responsavelCandidaturaId = linked?.applicationId || `proposta-${projeto.id}-${projeto.responsavelId}`;
        }
    } else {
        projeto.status = canonicalStatus;
    }
    if (canonicalStatus === "Cancelado") {
        const previousFreelancerId = Number(projeto.responsavelId || projeto.contratado) || null;
        const previousApplicationId = projeto.responsavelCandidaturaId || (previousFreelancerId ? `proposta-${projeto.id}-${previousFreelancerId}` : null);
        if (previousFreelancerId) {
            projeto.historicoResponsaveis ||= [];
            if (!projeto.historicoResponsaveis.some(item => Number(item.freelancerId) === previousFreelancerId && item.applicationId === previousApplicationId)) {
                projeto.historicoResponsaveis.push({ freelancerId: previousFreelancerId, applicationId: previousApplicationId, encerradoEm: projeto.canceladoEm || null, motivo: "cancelamento-do-projeto" });
            }
            projeto.responsavelAnteriorId ||= previousFreelancerId;
            projeto.responsavelAnteriorCandidaturaId ||= previousApplicationId;
        }
        if (projeto.responsavelId || projeto.responsavelCandidaturaId || projeto.contratado || projeto.recebendoCandidaturas !== false) projetosMigrados = true;
        projeto.responsavelId = null; projeto.responsavelCandidaturaId = null; projeto.contratado = null; projeto.recebendoCandidaturas = false;
        const previousApp = candidaturasExistentes.find(item => Number(item.projectId) === Number(projeto.id) && (item.applicationId === previousApplicationId || Number(item.freelancerId) === previousFreelancerId) && item.statusClass === "accepted");
        if (previousApp) {
            previousApp.previousStatusClass = "accepted"; previousApp.statusClass = "selection-ended"; previousApp.status = "Seleção encerrada"; previousApp.selectionEndedReason = "project-cancelled";
            localStorage.setItem("vexa_candidaturas", JSON.stringify(candidaturasExistentes));
        }
    }
    projeto.empresaId ||= "technova";
    if (previousStatus !== projeto.status || previousCompanyId !== projeto.empresaId) projetosMigrados = true;
    const candidaturasDoProjeto = candidaturasExistentes.filter(item => Number(item.projectId) === Number(projeto.id));
    if (candidaturasDoProjeto.length && Number(projeto.propostas) !== candidaturasDoProjeto.length) {
        projeto.propostas = candidaturasDoProjeto.length;
        projetosMigrados = true;
    }
    if (projeto.status === "Conclu\u00eddo" && !projeto.concluidoEm) {
        const conclusao = carregarDados("vexa_conclusoes", []).find(item => Number(item.projectId) === Number(projeto.id));
        if (conclusao?.completedAt) { projeto.concluidoEm = conclusao.completedAt; projetosMigrados = true; }
    }
}
for (const projeto of projetos) {
    const normalizedProjectStatus = normalizarTexto(projeto.status || "");
    if (!['em selecao', 'aberto para candidaturas'].includes(normalizedProjectStatus) || projeto.responsavelId || projeto.contratado) continue;
    const aprovada = candidaturasExistentes.find(item => Number(item.projectId) === Number(projeto.id) && item.statusClass === "accepted");
    if (!aprovada) continue;
    projeto.responsavelId = Number(aprovada.freelancerId);
    projeto.responsavelCandidaturaId = aprovada.applicationId;
    projeto.status = "Em seleção";
    aprovada.responsavelAtual = true;
    projetosMigrados = true;
}
if (projetosMigrados) localStorage.setItem("vexa_projetos", JSON.stringify(projetos));

/* ==================================================
   05. FREELANCERS DEMONSTRATIVOS
   ================================================== */

const freelancers = [

    {
        id: 1,
        nome: "Mariana Costa",
        especialidade: "UI/UX Designer",
        iniciais: "MC",
        avaliacao: "4.9",
        projetos: 12,
        habilidades: ["Figma", "UI Design", "UX"],
        descricao: "Especialista em interfaces digitais modernas, intuitivas e centradas no usuário."
    },

    {
        id: 2,
        nome: "Lucas Almeida",
        especialidade: "Desenvolvedor Front-end",
        iniciais: "LA",
        avaliacao: "4.8",
        projetos: 18,
        habilidades: ["HTML", "CSS", "JavaScript"],
        descricao: "Desenvolvedor focado na criação de experiências digitais modernas e responsivas."
    },

    {
        id: 3,
        nome: "Julia Martins",
        especialidade: "Social Media",
        iniciais: "JM",
        avaliacao: "5.0",
        projetos: 9,
        habilidades: ["Marketing", "Conteúdo", "Social Media"],
        descricao: "Especialista em estratégias de conteúdo, comunicação e redes sociais."
    },

    {
        id: 4,
        nome: "Rafael Lima",
        especialidade: "Designer de marca",
        iniciais: "RL",
        avaliacao: "4.9",
        projetos: 15,
        habilidades: ["Branding", "Illustrator", "Design"],
        descricao: "Criação de identidades visuais e posicionamento estratégico de marcas."
    }

];



/* ==================================================
   06. MENSAGENS DEMONSTRATIVAS
   ================================================== */

let mensagens = carregarDados("vexa_mensagens", {});


const respostasAutomaticas = [

    "Claro! Podemos alinhar os detalhes do projeto.",

    "Ótimo! Tenho disponibilidade para começar.",

    "Gostei da proposta. Podemos conversar melhor?",

    "Perfeito! Vou analisar os detalhes.",

    "Obrigado pelo contato! Fico à disposição."

];



/* ==================================================
   07. FUNÇÕES AUXILIARES
   ================================================== */

function atualizarIcones() {

    if (window.lucide) {

        window.lucide.createIcons();

    }

}


function formatarNumero(numero) {

    return String(numero).padStart(2, "0");

}


function protegerTexto(valor) {

    const elemento = document.createElement("div");

    elemento.textContent = String(valor ?? "");

    return elemento.innerHTML
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

}


function normalizarTexto(texto) {

    return String(texto)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

}


function atualizarAvatar() {

    if (!profileAvatar) return;

    profileAvatar.textContent =
        (empresa.nome || "Empresa")[0].toUpperCase();

}


function animarTela() {

    if (!workspace.animate) return;

    if (window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) return;


    workspace.getAnimations().forEach(animacao => {

        animacao.cancel();

    });


    workspace.animate(

        [
            {
                opacity: 0,
                transform: "translateY(8px)"
            },

            {
                opacity: 1,
                transform: "translateY(0)"
            }
        ],

        {
            duration: 280,
            easing: "ease-out"
        }

    );

}



/* ==================================================
   08. NAVEGAÇÃO PRINCIPAL
   ================================================== */

function selecionarAba(pagina) {

    navigation.forEach(botao => {

        const ativo = botao.dataset.page === pagina;

        botao.classList.toggle("active", ativo);

        if (ativo) {

            botao.setAttribute("aria-current", "page");

        } else {

            botao.removeAttribute("aria-current");

        }

    });

}


function navegar(pagina) {

    selecionarAba(pagina);


    switch (pagina) {

        case "inicio":

            renderizarInicio();

            break;


        case "projetos":

            renderizarProjetos();

            break;


        case "freelancers":

            renderizarFreelancers();

            break;

        case "candidaturas":

            renderizarCandidaturas();

            break;


        case "perfil":

            renderizarPerfil();

            break;


        default:

            selecionarAba("inicio");

            renderizarInicio();

    }


    atualizarIcones();

    animarTela();

    window.scrollTo(0, 0);

}


navigation.forEach(botao => {

    botao.addEventListener("click", evento => {

        evento.preventDefault();

        navegar(botao.dataset.page);

    });

});

function rotuloStatusCandidatura(statusClass) {
    return ({ pending: "Pendente", reviewing: "Em análise", accepted: "Aprovada", rejected: "Recusada", superseded: "Responsável substituído", "selection-ended": "Seleção encerrada", "proposal-cancelled": "Proposta cancelada", "partnership-ended": "Parceria encerrada" })[statusClass] || "Pendente";
}

function formularioAvaliacaoFreelancer(project, application) {
    const companyId = String(project.empresaId || empresa.empresaId || "technova");
    const isResponsible = Number(project.responsavelId || project.contratado) === Number(application.freelancerId)
        && project.responsavelCandidaturaId === application.applicationId;
    if (normalizarTexto(project.status || "") !== "concluido" || !isResponsible || application.statusClass !== "accepted") return "";
    const previous = window.VexaReviews?.getForProject(project.id, "company", companyId, "freelancer", application.freelancerId);
    if (previous) return `<div class="rating-sent"><strong>Avaliação enviada</strong><p>${"★".repeat(Number(previous.rating))}${"☆".repeat(5 - Number(previous.rating))}</p><small>${protegerTexto(previous.comment || "Sem comentário.")}</small></div>`;
    return window.VexaReviews?.formHtml({ projectId: project.id, applicationId: application.applicationId, reviewerType: "company", reviewerId: companyId, reviewerName: empresa.nome || "TechNova", targetType: "freelancer", targetId: Number(application.freelancerId), targetName: freelancers.find(item => Number(item.id) === Number(application.freelancerId))?.nome || "Freelancer" }) || "";
}

function reputacaoFreelancerHtml(freelancerId, className = "talent-rating") {
    const reviews = window.VexaReviews?.reviewsFor("freelancer", freelancerId) || [];
    if (!reviews.length) return `<div class="${className}"><span>Ainda sem avaliações</span></div>`;
    const average = reviews.reduce((sum, item) => sum + Number(item.rating), 0) / reviews.length;
    return `<div class="${className}"><i data-lucide="star"></i><strong>${average.toFixed(1)}</strong><span>· ${reviews.length} ${reviews.length === 1 ? "avaliação" : "avaliações"}</span></div>`;
}

function parceriaAtiva(application, project) {
    return application?.statusClass === "accepted" && project
        && Number(application.projectId) === Number(project.id)
        && Number(project.responsavelId || project.contratado) === Number(application.freelancerId)
        && project.responsavelCandidaturaId === application.applicationId
        && ["em selecao", "em andamento"].includes(normalizarTexto(project.status || ""));
}

function cartaoParceriaAtiva(application, project) {
    const person = freelancers.find(item => Number(item.id) === Number(application.freelancerId));
    const portfolio = carregarDados(`vexa_portfolio_freelancer_${Number(application.freelancerId)}`, {});
    const photoUrl = portfolioExternalUrl(portfolio?.fotoUrl || portfolio?.avatarUrl || "");
    const avatar = photoUrl
        ? `<img src="${escapePortfolioCompany(photoUrl)}" alt="Foto de ${escapePortfolioCompany(person?.nome || "Freelancer")}">`
        : protegerTexto(person?.iniciais || "FR");
    const ongoing = normalizarTexto(project.status) === "em andamento";
    const approvedAt = application.reviewedAt || application.approvedAt;
    return `<article class="managed-application active-partnership" id="managed-partnership-${protegerTexto(application.applicationId)}" data-project-id="${Number(project.id)}" data-application-id="${protegerTexto(application.applicationId)}">
        <header><div class="managed-application-heading-copy"><span class="managed-application-project">${protegerTexto(project.nome)}</span><span class="managed-application-category">${protegerTexto(project.categoria || "Projeto")}</span></div><span class="proposal-status accepted">${ongoing ? "Em andamento" : "Parceria ativa"}</span></header>
        <div class="managed-application-candidate"><div class="partnership-person"><span class="partnership-avatar">${avatar}</span><div><h2>${protegerTexto(person?.nome || `Freelancer ${application.freelancerId}`)}</h2><span>${protegerTexto(person?.especialidade || "Profissional selecionado")}</span></div></div><span>${approvedAt ? "Aprovada em " + protegerTexto(new Date(approvedAt).toLocaleDateString("pt-BR")) : "Candidatura aprovada"}</span></div>
        <div class="managed-application-actions">
            <button class="btn-text" data-application-profile="${Number(application.freelancerId)}" data-application-project="${Number(project.id)}" data-application-id="${protegerTexto(application.applicationId)}">Ver portfólio</button>
            <button class="btn-text" data-project="${Number(project.id)}">Ver projeto</button>
            <button class="btn-icon" data-conversation="${Number(application.freelancerId)}" data-conversation-project="${Number(project.id)}" data-conversation-application="${protegerTexto(application.applicationId)}" aria-label="Abrir conversa desta parceria"><i data-lucide="message-circle"></i></button>
            <button class="btn-reject-application" type="button" data-cancel-partnership="${protegerTexto(application.applicationId)}">Cancelar parceria</button>
        </div>
    </article>`;
}

function cartaoCandidatura(application) {
    const project = projetos.find(item => Number(item.id) === Number(application.projectId));
    const person = freelancers.find(item => Number(item.id) === Number(application.freelancerId));
    const status = application.statusClass || "pending";
    const canDecideForProject = project && ["aberto para candidaturas", "em selecao"].includes(normalizarTexto(project.status || "")) && !project.contratado && !project.responsavelId;
    const ratingControl = project ? formularioAvaliacaoFreelancer(project, application) : "";
    return `<article class="managed-application" id="managed-application-${protegerTexto(application.applicationId)}" data-managed-application="${protegerTexto(application.applicationId)}" data-project-id="${Number(application.projectId)}">
        <header><div class="managed-application-heading-copy"><span class="managed-application-project">${protegerTexto(project?.nome || application.projectName || application.title || "Projeto")}</span>${project?.categoria ? `<span class="managed-application-category">${protegerTexto(project.categoria)}</span>` : ""}</div><span class="proposal-status ${status}">${rotuloStatusCandidatura(status)}</span></header>
        <div class="managed-application-candidate"><h2>${protegerTexto(person?.nome || `Freelancer ${application.freelancerId}`)}</h2><span>Enviada em ${protegerTexto(application.createdAt ? new Date(application.createdAt).toLocaleString("pt-BR") : application.date || "Data não informada")}</span></div>
        ${application.message ? '<div class="managed-application-message"><strong>Mensagem de apresenta&#231;&#227;o</strong><p>' + protegerTexto(application.message) + '</p></div>' : '<p class="managed-application-no-message">Sem mensagem de apresenta&#231;&#227;o.</p>'}
        ${ratingControl ? `<div class="managed-application-rating">${ratingControl}</div>` : ""}
        <div class="managed-application-actions">
            <button class="btn-text" data-application-profile="${Number(application.freelancerId)}" data-application-project="${Number(application.projectId)}" data-application-id="${protegerTexto(application.applicationId)}">Ver portfólio</button>
            ${Number(application.freelancerId) === 1 ? `<button class="btn-text" data-application-resume="${protegerTexto(application.applicationId)}">Consultar currículo</button>` : ""}
            <button class="btn-icon" data-conversation="${Number(application.freelancerId)}" data-conversation-project="${Number(application.projectId)}" data-conversation-application="${protegerTexto(application.applicationId)}" aria-label="Abrir conversa"><i data-lucide="message-circle"></i></button>
            ${status === "pending" ? `<button class="btn-secondary" data-review-application="${protegerTexto(application.applicationId)}">Iniciar análise</button>` : ""}
            ${status === "pending" || status === "reviewing" ? canDecideForProject ? `<button class="btn-primary" data-decide-application="accepted" data-application-id="${protegerTexto(application.applicationId)}">Aprovar</button><button class="btn-reject-application" data-decide-application="rejected" data-application-id="${protegerTexto(application.applicationId)}">Recusar</button>` : `<span class="proposal-status">${normalizarTexto(project?.status || "") === "cancelado" ? "Projeto cancelado: candidaturas bloqueadas" : "Aguarde a liberação do projeto para decidir"}</span>` : ""}
        </div>
    </article>`;
}

function renderizarCandidaturas() {
    const candidaturas = carregarDados("vexa_candidaturas", []).filter(item =>
        (item.company === "TechNova" || item.companyId === "technova")
        && (!projetos.some(project => Number(project.id) === Number(item.projectId)) || normalizarTexto(projetos.find(project => Number(project.id) === Number(item.projectId))?.status || "") !== "cancelado")
    );
    const partnerships = candidaturas.filter(application => parceriaAtiva(application, projetos.find(item => Number(item.id) === Number(application.projectId))));
    const activeIds = new Set(partnerships.map(application => application.applicationId));
    const otherApplications = candidaturas.filter(application => !activeIds.has(application.applicationId));
    workspace.innerHTML = `
        <section class="welcome application-management-heading"><div><p class="eyebrow">TechNova</p><h1>Gerenciamento de candidaturas</h1><p>Acompanhe candidaturas recebidas e parcerias por projeto.</p></div></section>
        <section class="application-partnerships" aria-labelledby="activePartnershipsTitle">
            <div class="section-header"><h2 id="activePartnershipsTitle">Parcerias ativas</h2><span class="proposal-label">${partnerships.length}</span></div>
            <div class="application-management-list">
                ${partnerships.length ? partnerships.map(application => cartaoParceriaAtiva(application, projetos.find(item => Number(item.id) === Number(application.projectId)))).join("") : '<div class="proposal-empty"><h2>Nenhuma parceria ativa</h2><p>Quando uma candidatura for aprovada, a parceria aparecerá aqui.</p></div>'}
            </div>
        </section>
        <section class="application-received" aria-labelledby="receivedApplicationsTitle">
            <div class="section-header"><h2 id="receivedApplicationsTitle">Candidaturas recebidas e histórico</h2><span class="proposal-label">${otherApplications.length}</span></div>
            <div class="application-management-list">
                ${otherApplications.length ? otherApplications.map(cartaoCandidatura).join("") : '<div class="proposal-empty"><h2>Nenhuma candidatura pendente ou encerrada</h2><p>As novas propostas aparecerão aqui.</p></div>'}
            </div>
        </section>`;
    atualizarIcones();
}

function notificarStatusCandidatura(application, statusClass) {
    const freelancerId = Number(application.freelancerId);
    if (!freelancerId) return;
    const notifications = getNotificationsEmpresa();
    const id = `application-status-${application.applicationId}-${statusClass}`;
    if (notifications.some(item => item.id === id)) return;
    const statusLabel = rotuloStatusCandidatura(statusClass);
    notifications.unshift({ id, type: "application-status", recipient: `freelancer:${freelancerId}`, sender: "TechNova", projectId: application.projectId, projectName: application.projectName || application.title, applicationId: application.applicationId, status: statusLabel, preview: `Status atualizado para ${statusLabel}. Projeto: ${application.projectName || application.title}.`, timestamp: application.reviewedAt, read: false });
    saveNotificationsEmpresa(notifications);
}

function alterarStatusCandidatura(applicationId, statusClass, substituirResponsavel = false) {
    const candidaturas = carregarDados("vexa_candidaturas", []);
    const application = candidaturas.find(item => item.applicationId === applicationId);
    if (!application || !["pending", "reviewing"].includes(application.statusClass || "pending") || application.statusClass === statusClass) return false;
    const project = projetos.find(item => Number(item.id) === Number(application.projectId));
    if (statusClass === "accepted") {
        const normalizedStatus = normalizarTexto(project?.status || "");
        if (!project || !["aberto para candidaturas", "em selecao"].includes(normalizedStatus) || project.contratado) return false;
        const otherApproved = candidaturas.some(item => item.statusClass === "accepted" && item.applicationId !== applicationId && parceriaAtiva(item, project));
        const otherResponsible = project.responsavelId && (Number(project.responsavelId) !== Number(application.freelancerId) || project.responsavelCandidaturaId !== application.applicationId);
        if ((otherApproved || otherResponsible) && !substituirResponsavel) return false;
        if (otherResponsible || otherApproved) {
            project.historicoResponsaveis ||= [];
            const previous = project.responsavelId ? { freelancerId: Number(project.responsavelId), applicationId: project.responsavelCandidaturaId || null } : null;
            if (previous && !project.historicoResponsaveis.some(item => item.applicationId === previous.applicationId)) project.historicoResponsaveis.push({ ...previous, substituidoEm: new Date().toISOString() });
            const previousApplication = candidaturas.find(item => item !== application && Number(item.projectId) === Number(application.projectId) && item.statusClass === "accepted" && (previous?.applicationId ? item.applicationId === previous.applicationId : true));
            if (previousApplication) {
                previousApplication.previousStatusClass = "accepted";
                previousApplication.statusClass = "superseded";
                previousApplication.status = "Responsável substituído";
                previousApplication.responsavelAtual = false;
                previousApplication.substituidoEm = new Date().toISOString();
            }
        }
        project.responsavelId = Number(application.freelancerId);
        project.responsavelCandidaturaId = application.applicationId;
        project.recebendoCandidaturas = false;
        candidaturas.forEach(item => { if (Number(item.projectId) === Number(application.projectId)) item.responsavelAtual = item.applicationId === application.applicationId; });
        if (normalizedStatus === "aberto para candidaturas") project.status = "\u0045m sele\u00e7\u00e3o";
    }
    application.statusClass = statusClass;
    application.status = rotuloStatusCandidatura(statusClass);
    application.reviewedAt = new Date().toISOString();
    localStorage.setItem("vexa_candidaturas", JSON.stringify(candidaturas));
    if (statusClass === "accepted") salvarDados();
    notificarStatusCandidatura(application, statusClass);
    return true;
}

function aprovarCandidatura(applicationId) {
    const application = carregarDados("vexa_candidaturas", []).find(item => item.applicationId === applicationId);
    const project = application && projetos.find(item => Number(item.id) === Number(application.projectId));
    if (!application || !project) return false;
    const applications = carregarDados("vexa_candidaturas", []);
    const anotherApproved = applications.some(item => item.statusClass === "accepted" && item.applicationId !== applicationId && parceriaAtiva(item, project));
    const anotherResponsible = project.responsavelId && (Number(project.responsavelId) !== Number(application.freelancerId) || project.responsavelCandidaturaId !== application.applicationId);
    const apply = replace => {
        if (alterarStatusCandidatura(applicationId, "accepted", replace)) renderizarCandidaturas();
    };
    if (anotherApproved || anotherResponsible) {
        const currentName = freelancers.find(item => Number(item.id) === Number(project.responsavelId))?.nome || "outro Freelancer aprovado";
        abrirModal("Substituir Freelancer responsável?", `O projeto já tem ${currentName} aprovado ou responsável. Confirmar substituir pelo Freelancer desta candidatura? O histórico será preservado.`, project.nome, () => apply(true));
        return true;
    }
    apply(false);
    return true;
}

async function consultarCurriculoFreelancer() {
    if (!window.indexedDB) { mostrarNotificacao("Este navegador não oferece acesso ao currículo salvo."); return; }
    try {
        const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open("vexa_portfolio", 1);
            request.onupgradeneeded = () => {
                if (!request.result.objectStoreNames.contains("curriculos")) request.result.createObjectStore("curriculos", { keyPath: "freelancerId" });
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const resume = await new Promise((resolve, reject) => {
            const request = db.transaction("curriculos", "readonly").objectStore("curriculos").get(1);
            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => reject(request.error);
        });
        db.close();
        if (!resume?.blob) { mostrarNotificacao("Mariana ainda não salvou um currículo no portfólio."); return; }
        const url = URL.createObjectURL(resume.blob);
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener";
        link.download = resume.name || "curriculo-mariana";
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
        mostrarNotificacao("Não foi possível abrir o currículo salvo.");
    }
}

profileAvatar?.addEventListener("click", () => {

    navegar("perfil");

});


document.querySelector(".logo")?.addEventListener(
    "click",
    evento => {

        evento.preventDefault();

        navegar("inicio");

    }
);



/* ==================================================
   09. TABELA DE PROJETOS
   ================================================== */

function criarTabela(lista) {

    if (!lista.length) {

        return `

            <div class="proposal-empty">

                <i data-lucide="folder-open"></i>

                <h3>Nenhum projeto cadastrado</h3>

                <p>Publique seu primeiro projeto na VEXA.</p>

            </div>

        `;

    }


    return `

        <div class="projects-table">

            <div class="table-header">

                <span>Nome do projeto</span>

                <span>Status</span>

                <span>Propostas</span>

            </div>


            ${lista.map(projeto => `

                <button
                    class="project-row project-button"
                    data-project="${projeto.id}"
                    type="button"
                >

                    <div class="project-info">

                        <div class="project-icon">

                            <i data-lucide="${protegerTexto(projeto.icone)}"></i>

                        </div>


                        <div>

                            <h3>${protegerTexto(projeto.nome)}</h3>

                            <p>${protegerTexto(projeto.categoria)}${projeto.publicadoEm ? ` · Publicado em ${new Date(projeto.publicadoEm).toLocaleDateString("pt-BR")}` : ""}${(projeto.orcamento ?? projeto.budget) != null ? ` · R$ ${Number(projeto.orcamento ?? projeto.budget).toLocaleString("pt-BR")}` : ""}</p>
                            ${normalizarTexto(projeto.status || "") === "cancelado" ? `<small class="project-locked-label"><i data-lucide="lock"></i> Projeto bloqueado</small>` : projeto.responsavelId || projeto.contratado ? `<small>Responsável: ${protegerTexto(freelancers.find(person => Number(person.id) === Number(projeto.responsavelId || projeto.contratado))?.nome || "Freelancer")}</small>` : ""}

                        </div>

                    </div>


                    <span class="status">

                        <span class="indicator"></span>

                        ${protegerTexto(projeto.status)}

                    </span>


                    <span class="proposal-count">

                        ${formatarNumero(projeto.propostas)}

                    </span>

                </button>

            `).join("")}

        </div>

    `;

}



/* ==================================================
   10. DASHBOARD EMPRESARIAL
   ================================================== */

function renderizarInicio() {

    const ativos = projetos.filter(projeto => ["Aberto para candidaturas", "Em seleção", "Em andamento"].includes(projeto.status)).length;


    const propostas = projetos.reduce(

        (total, projeto) => total + Number(projeto.propostas || 0),

        0

    );


    const contratacoes = 1 + projetos.filter(

        projeto => projeto.contratado

    ).length;


    workspace.innerHTML = `

        <section class="welcome">

            <div class="welcome-text">

                <span class="eyebrow">

                    <span class="indicator"></span>

                    SEU WORKSPACE

                </span>


                <h1>Olá, ${protegerTexto(empresa.nome)}.</h1>


                <p>

                    Tudo o que sua empresa precisa,
                    em um só lugar.

                </p>

            </div>


            <button class="btn-primary" id="new-project">

                <i data-lucide="plus"></i>

                Novo projeto

            </button>

        </section>



        <section class="overview">

            <article class="metric">

                <span>Projetos ativos</span>

                <strong>${formatarNumero(ativos)}</strong>

                <small>Em andamento</small>

            </article>


            <article class="metric">

                <span>Propostas recebidas</span>

                <strong>${formatarNumero(propostas)}</strong>

                <small>Novas possibilidades</small>

            </article>


            <article class="metric">

                <span>Contratações</span>

                <strong>${formatarNumero(contratacoes)}</strong>

                <small>Talentos selecionados</small>

            </article>

        </section>



        <section class="projects-section">

            <div class="section-header">

                <h2>Projetos recentes</h2>


                <button class="btn-text" id="view-projects">

                    Ver todos

                    <i data-lucide="arrow-up-right"></i>

                </button>

            </div>


            ${criarTabela(projetos.slice(0, 3))}

        </section>



        <footer class="workspace-footer">

            VEXA / Workspace empresarial

        </footer>

    `;

}



/* ==================================================
   11. PÁGINA DE PROJETOS
   ================================================== */

function renderizarProjetos() {

    workspace.innerHTML = `

        <section class="welcome">

            <div>

                <span class="eyebrow">

                    GERENCIAMENTO

                </span>


                <h1>Meus projetos.</h1>


                <p>

                    Acompanhe e gerencie suas oportunidades.

                </p>

            </div>


            <button class="btn-primary" id="new-project">

                <i data-lucide="plus"></i>

                Novo projeto

            </button>

        </section>


        <div class="project-lifecycle-summary">${statusProjetoValidos.map(status => `<span class="proposal-status">${protegerTexto(status)}: ${projetos.filter(item => item.status === status).length}</span>`).join(" ")}</div>
        ${criarTabela(projetos)}

    `;

}



/* ==================================================
   12. CADASTRO DE PROJETOS
   ================================================== */

function renderizarNovoProjeto() {
    editingProjectId = null;

    selecionarAba("projetos");


    workspace.innerHTML = `

        <button
            class="btn-text back-button"
            data-navigate="projetos"
        >

            <i data-lucide="arrow-left"></i>

            Voltar aos projetos

        </button>



        <section class="welcome">

            <div>

                <span class="eyebrow">

                    NOVA OPORTUNIDADE

                </span>


                <h1>Novo projeto.</h1>


                <p>

                    Encontre os talentos certos para sua ideia.

                </p>

            </div>

        </section>



        <form class="form-panel" id="project-form">

            <div class="form-group">

                <label for="project-name">

                    Nome do projeto

                </label>


                <input
                    id="project-name"
                    name="nome"
                    placeholder="Ex.: Criação de um website"
                    required
                >

            </div>



            <div class="form-group">

                <label for="project-category">

                    Categoria

                </label>


                <select
                    id="project-category"
                    name="categoria"
                    required
                >

                    <option value="">Selecione uma categoria</option>

                    <option>Design</option>

                    <option>Desenvolvimento</option>

                    <option>Marketing</option>

                    <option>Redação</option>

                    <option>Outros</option>

                </select>

            </div>



            <div class="form-group">

                <label for="project-description">

                    Descrição do projeto

                </label>


                <textarea
                    id="project-description"
                    name="descricao"
                    placeholder="Descreva o que sua empresa precisa..."
                    required
                ></textarea>

            </div>



            <div class="form-actions">

                <button class="btn-primary" type="submit">

                    <i data-lucide="check"></i>

                    Publicar projeto

                </button>


                <button
                    class="btn-text"
                    type="button"
                    data-navigate="projetos"
                >

                    Cancelar

                </button>

            </div>

        </form>

    `;


    atualizarIcones();

    animarTela();

    window.scrollTo(0, 0);

}



/* ==================================================
   13. CANDIDATOS DOS PROJETOS
   ================================================== */

function obterCandidatos(projeto) {
    if (projeto.id > 100) {
        const ids = carregarDados("vexa_candidaturas", []).filter(a => Number(a.projectId) === Number(projeto.id)).map(a => Number(a.freelancerId));
        return freelancers.filter(f => ids.includes(f.id));
    }


    if (!projeto.propostas) return [];


    const categoria = normalizarTexto(projeto.categoria);


    let ids = [1, 2, 3, 4];


    if (categoria.includes("design")) {

        ids = [1, 4, 2, 3];

    } else if (categoria.includes("desenvolvimento")) {

        ids = [2, 1, 4, 3];

    } else if (categoria.includes("marketing")) {

        ids = [3, 4, 1, 2];

    }


    return ids
        .map(id => freelancers.find(f => f.id === id))
        .filter(Boolean)
        .slice(0, Math.min(2, projeto.propostas));

    if (projeto.empresa === "TechNova" && projeto.nome === "Identidade visual completa para startup") {
        return [freelancers.find(f => f.id === 1)].filter(Boolean);
    }
}



/* ==================================================
   14. DETALHES E PROPOSTAS DO PROJETO
   ================================================== */

function abrirProjeto(id) {

    const projeto = projetos.find(

        item => item.id === id

    );


    if (!projeto) return;


    selecionarAba("projetos");


    const candidatos = obterCandidatos(projeto);
    const candidaturasDoProjeto = carregarDados("vexa_candidaturas", []).filter(item => Number(item.projectId) === Number(projeto.id));
    const entradasCandidatura = candidaturasDoProjeto.length
        ? candidaturasDoProjeto.map(candidatura => ({ candidatura, freelancer: freelancers.find(item => Number(item.id) === Number(candidatura.freelancerId)) })).filter(entry => entry.freelancer)
        : candidatos.map(freelancer => ({ freelancer, candidatura: null }));
    const projetoCancelado = normalizarTexto(projeto.status || "") === "cancelado";
    const responsavelHistorico = (projeto.historicoResponsaveis || []).at(-1);
    const nomeResponsavelAnterior = responsavelHistorico?.freelancerName || freelancers.find(person => Number(person.id) === Number(responsavelHistorico?.freelancerId || projeto.responsavelAnteriorId))?.nome;


    workspace.innerHTML = `

        <button
            class="btn-text back-button"
            data-navigate="projetos"
        >

            <i data-lucide="arrow-left"></i>

            Voltar aos projetos

        </button>



        <section class="welcome">

            <div>

                <span class="eyebrow">

                    ${protegerTexto(projeto.categoria)}

                </span>


                <h1>${protegerTexto(projeto.nome)}</h1>


                <p>

                    <span class="indicator"></span>

                    ${protegerTexto(projeto.status)}

                </p>

            </div>

        </section>



        <section class="project-description">

            <h2>Sobre o projeto</h2>

            <p>${protegerTexto(projeto.descricao)}</p>

        </section>

        <section class="project-lifecycle-actions">
            <p>Responsável: <strong>${projetoCancelado ? "Projeto bloqueado" : protegerTexto(freelancers.find(person => Number(person.id) === Number(projeto.responsavelId || projeto.contratado))?.nome || "Ainda não escolhido")}</strong>${projeto.iniciadoEm ? ` · Início: ${new Date(projeto.iniciadoEm).toLocaleDateString("pt-BR")}` : ""}${projeto.concluidoEm ? ` · Concluído em: ${new Date(projeto.concluidoEm).toLocaleDateString("pt-BR")}` : ""}</p>
            ${nomeResponsavelAnterior && Number(responsavelHistorico?.freelancerId || projeto.responsavelAnteriorId) !== Number(projeto.responsavelId) ? `<p>Responsável anterior (histórico): <strong>${protegerTexto(nomeResponsavelAnterior)}</strong></p>` : ""}
            ${projeto.status === "Aberto para candidaturas" ? `<button class="btn-secondary" data-edit-project="${projeto.id}">Editar projeto</button>` : ""}
            ${projeto.status === "Aberto para candidaturas" ? `<button class="btn-secondary" data-project-status="${projeto.id}" data-next-status="Em seleção">Encerrar candidaturas</button><button class="btn-text" data-cancel-project="${projeto.id}">Cancelar projeto</button>` : ""}
            ${projeto.status === "Em seleção" ? `<button class="btn-secondary" data-project-status="${projeto.id}" data-next-status="Aberto para candidaturas">Reabrir candidaturas</button><button class="btn-text" data-cancel-project="${projeto.id}">Cancelar projeto</button>` : ""}
            ${projeto.status === "Em andamento" ? `<button class="btn-primary" data-complete-project="${projeto.id}" data-complete-freelancer="${Number(projeto.responsavelId || projeto.contratado)}">Marcar projeto como concluído</button><button class="btn-text" data-cancel-project="${projeto.id}">Cancelar projeto</button>` : ""}
            ${projetoCancelado ? `<button class="btn-primary" data-reopen-project="${projeto.id}">Reabrir projeto</button>` : ""}
        </section>



        <div class="section-header">

            <h2>Propostas recebidas</h2>


            <span class="proposal-label">

                ${projeto.propostas} propostas

            </span>

        </div>



        <div class="proposal-list">

            ${entradasCandidatura.map(({ freelancer, candidatura }, index) => {
                const applicationId = candidatura?.applicationId || `proposta-${projeto.id}-${freelancer.id}`;
                const applicationStatus = candidatura?.status || (projeto.contratado === freelancer.id ? "Aprovada" : projeto.contratado ? "Projeto contratado" : "Em análise");
                const applicationStatusClass = candidatura?.statusClass || (projeto.contratado === freelancer.id ? "accepted" : projeto.contratado ? "rejected" : "pending");
                const canAcceptApplication = !projetoCancelado && ["pending", "reviewing"].includes(applicationStatusClass) && !projeto.contratado && !projeto.responsavelId;
                const canRejectApplication = Boolean(candidatura) && canAcceptApplication;
                const currentAcceptedProposal = applicationStatusClass === "accepted" && Number(projeto.responsavelId || projeto.contratado) === Number(freelancer.id) && projeto.responsavelCandidaturaId === applicationId && ["em selecao", "em andamento"].includes(normalizarTexto(projeto.status || ""));
                return `

                <article class="proposal-card" id="application-${protegerTexto(applicationId)}" data-application-id="${protegerTexto(applicationId)}">

                    <div class="proposal-top">

                        <div class="proposal-person">

                            <div class="freelancer-avatar">

                                ${freelancer.iniciais}

                            </div>


                            <div>

                                <h3>${freelancer.nome}</h3>

                                <p>${freelancer.especialidade}</p>


                ${reputacaoFreelancerHtml(freelancer.id, "proposal-rating")}
                                <span class="proposal-status ${applicationStatusClass}">${protegerTexto(applicationStatus)}</span>

                            </div>

                        </div>



                        <div class="proposal-price">

                            <strong>

                                ${index === 0
                                    ? "R$ 850,00"
                                    : "R$ 1.200,00"}

                            </strong>


                            <span>

                                Entrega em ${index === 0 ? 7 : 10} dias

                            </span>

                        </div>

                    </div>



                    <div class="proposal-actions">

                        <button
                            class="btn-text"
                            data-freelancer="${freelancer.id}"
                            data-return-project="${projeto.id}"
                        >

                            Ver perfil

                            <i data-lucide="arrow-up-right"></i>

                        </button>



                        <div class="proposal-buttons">

                            <button
                                class="btn-icon"
                                data-conversation="${freelancer.id}"
                                data-conversation-project="${projeto.id}"
                                data-conversation-application="${protegerTexto(applicationId)}"
                                title="Enviar mensagem"
                                aria-label="Enviar mensagem"
                            >

                                <i data-lucide="message-circle"></i>

                            </button>



                            <button
                                class="btn-primary"
                                data-accept-project="${projeto.id}"
                                data-accept-freelancer="${freelancer.id}"
                                ${!canAcceptApplication ? "disabled" : ""}
                            >

                                <i data-lucide="check"></i>


                                ${applicationStatusClass === "accepted"

                                    ? "Proposta aceita"

                                    : applicationStatusClass === "rejected"

                                        ? "Candidatura recusada"

                                        : "Aceitar proposta"}

                            </button>
                            ${canRejectApplication ? `<button class="btn-reject-application" type="button" data-reject-project="${projeto.id}" data-reject-freelancer="${freelancer.id}" data-reject-application="${protegerTexto(applicationId)}">Recusar candidatura</button>` : ""}
                            ${currentAcceptedProposal ? `<button class="btn-reject-application" type="button" data-cancel-proposal="${protegerTexto(applicationId)}">Cancelar proposta</button>` : ""}
                            ${projeto.status === "Em andamento" && Number(projeto.responsavelId || projeto.contratado) === Number(freelancer.id) ? `
                            <button class="btn-text" data-complete-project="${projeto.id}" data-complete-freelancer="${freelancer.id}">
                                Marcar projeto concluído
                            </button>` : ""}

                        </div>

                    </div>

                </article>

            `;
            }).join("")}



            ${!candidatos.length ? `

                <div class="proposal-empty">

                    <i data-lucide="inbox"></i>

                    <h3>Nenhuma proposta recebida</h3>

                    <p>

                        As propostas dos freelancers aparecerão aqui.

                    </p>

                </div>

            ` : ""}

        </div>

    `;


    atualizarIcones();

    animarTela();

    window.scrollTo(0, 0);

}



/* ==================================================
   15. EXPLORAR TALENTOS
   ================================================== */

function renderizarFreelancers() {

    workspace.innerHTML = `

        <section class="welcome">

            <div>

                <span class="eyebrow">

                    TALENTOS VEXA

                </span>


                <h1>Encontre o talento certo.</h1>


                <p>

                    Conecte-se com profissionais que
                    transformam ideias em realidade.

                </p>

            </div>

        </section>



        <div class="search-container">

            <i data-lucide="search"></i>


            <input
                id="freelancer-search"
                aria-label="Buscar freelancers"
                placeholder="Buscar por nome, especialidade ou habilidade..."
                autocomplete="off"
            >

        </div>



        <div
            class="freelancer-grid"
            id="freelancer-grid"
        ></div>

    `;


    listarFreelancers(freelancers);

}



/* ==================================================
   16. CARDS DOS FREELANCERS
   ================================================== */

function listarFreelancers(lista) {

    const grid = document.getElementById("freelancer-grid");


    if (!grid) return;


    grid.innerHTML = lista.map(freelancer => `

        <article class="freelancer-card">

            <div class="talent-header">

                <div class="freelancer-avatar">

                    ${freelancer.iniciais}

                </div>


                <span class="availability">

                    <span class="indicator"></span>

                    Disponível

                </span>

            </div>



            <h2>${freelancer.nome}</h2>

            <p>${freelancer.especialidade}</p>



            ${reputacaoFreelancerHtml(freelancer.id)}



            <div class="skills">

                ${freelancer.habilidades.map(habilidade => `

                    <span class="skill-tag">

                        ${habilidade}

                    </span>

                `).join("")}

            </div>



            <div class="talent-actions">

                <button
                    class="btn-primary"
                    data-freelancer="${freelancer.id}"
                >

                    Ver perfil

                    <i data-lucide="arrow-up-right"></i>

                </button>



                <button
                    class="btn-icon"
                    data-conversation="${freelancer.id}"
                    title="Enviar mensagem"
                    aria-label="Enviar mensagem"
                >

                    <i data-lucide="message-circle"></i>

                </button>

            </div>

        </article>

    `).join("");



    if (!lista.length) {

        grid.innerHTML = `

            <div class="proposal-empty">

                <i data-lucide="search"></i>

                <h3>Nenhum profissional encontrado</h3>

                <p>Tente pesquisar por outro termo.</p>

            </div>

        `;

    }


    atualizarIcones();

}



/* ==================================================
   17. PERFIL INDIVIDUAL DO FREELANCER
   ================================================== */

function escapePortfolioCompany(value) {
    return protegerTexto(value ?? "");
}

function portfolioText(value) {
    return typeof value === "string" ? value.trim() : "";
}

function portfolioSection(title, content) {
    return content ? `<section class="profile-section company-portfolio-section"><h2>${title}</h2>${content}</section>` : "";
}

function portfolioExternalUrl(value) {
    try {
        const url = new URL(String(value));
        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch {
        return "";
    }
}

const companyPortfolioResumeCache = new Map();

async function carregarCurriculoPortfolioEmpresa(freelancerId) {
    const container = document.getElementById("companyPortfolioResume");
    if (!container || !window.indexedDB || typeof indexedDB.databases !== "function") return;
    try {
        const databases = await indexedDB.databases();
        if (!databases.some(database => database.name === "vexa_portfolio")) return;
        const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open("vexa_portfolio", 1);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        if (!db.objectStoreNames.contains("curriculos")) { db.close(); return; }
        const resume = await new Promise((resolve, reject) => {
            const request = db.transaction("curriculos", "readonly").objectStore("curriculos").get(Number(freelancerId));
            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => reject(request.error);
        });
        db.close();
        if (!resume?.blob || !container.isConnected) return;
        companyPortfolioResumeCache.set(Number(freelancerId), resume);
        container.innerHTML = `<button class="company-portfolio-download" type="button" data-download-portfolio-resume="${Number(freelancerId)}"><i data-lucide="download"></i>Baixar ${escapePortfolioCompany(resume.name || "currÃ­culo")}</button>`;
        atualizarIcones();
    } catch {
        // O portfÃ³lio continua visÃ­vel mesmo quando o navegador nÃ£o permite ler o currÃ­culo.
    }
}

function baixarCurriculoPortfolioEmpresa(freelancerId) {
    const resume = companyPortfolioResumeCache.get(Number(freelancerId));
    if (!resume?.blob) return;
    const url = URL.createObjectURL(resume.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = resume.name || "curriculo";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function voltarParaCandidaturas() {
    const context = candidaturaPortfolioReturn;
    navegar("candidaturas");
    requestAnimationFrame(() => {
        window.scrollTo(0, context?.scrollY || 0);
        if (!context?.applicationId) return;
        const card = document.getElementById(`managed-application-${context.applicationId}`);
        if (!card) return;
        const bounds = card.getBoundingClientRect();
        if (bounds.top < 0 || bounds.bottom > window.innerHeight) card.scrollIntoView({ block: "center", behavior: "smooth" });
        card.classList.add("portfolio-return-target");
        window.setTimeout(() => card.classList.remove("portfolio-return-target"), 1800);
    });
}

function abrirPerfilFreelancer(id, projetoOrigem = null, candidaturaOrigem = null) {
    const freelancer = freelancers.find(item => Number(item.id) === Number(id));
    if (!freelancer) return;

    if (candidaturaOrigem) {
        candidaturaPortfolioReturn = {
            applicationId: String(candidaturaOrigem),
            projectId: Number(projetoOrigem),
            scrollY: window.scrollY
        };
    }
    selecionarAba(candidaturaOrigem ? "candidaturas" : projetoOrigem ? "projetos" : "freelancers");

    const storedPortfolio = carregarDados(`vexa_portfolio_freelancer_${Number(id)}`, null);
    const portfolio = typeof vexaLoadPortfolio === "function" ? vexaLoadPortfolio(Number(id)) : (storedPortfolio || {});
    const hasStored = Boolean(storedPortfolio && typeof storedPortfolio === "object");
    const value = (field, fallback = "") => {
        if (hasStored && Object.prototype.hasOwnProperty.call(storedPortfolio, field)) return storedPortfolio[field];
        if (Array.isArray(portfolio[field]) && portfolio[field].length === 0) return fallback;
        return portfolio[field] || fallback;
    };
    const name = portfolioText(value("nome", freelancer.nome)) || freelancer.nome;
    const profession = portfolioText(value("profissao", freelancer.especialidade));
    const location = portfolioText(value("localizacao"));
    const headline = portfolioText(value("headline"));
    const about = portfolioText(value("sobre", freelancer.descricao));
    const rawSkills = Array.isArray(value("skills", freelancer.habilidades)) ? value("skills", freelancer.habilidades) : [];
    const skills = rawSkills.map(portfolioText).filter(Boolean);
    const initials = name.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase();
    const photoUrl = portfolioExternalUrl(value("fotoUrl", ""));
    const picture = photoUrl
        ? `<img class="company-portfolio-photo" src="${escapePortfolioCompany(photoUrl)}" alt="Foto de ${escapePortfolioCompany(name)}">`
        : `<span aria-hidden="true">${escapePortfolioCompany(initials)}</span>`;
    const backButton = candidaturaOrigem
        ? `<button class="btn-text back-button company-portfolio-back" type="button" data-return-candidatures="true"><i data-lucide="arrow-left"></i>Voltar &agrave;s Candidaturas</button>`
        : projetoOrigem
            ? `<button class="btn-text back-button company-portfolio-back" type="button" data-project="${Number(projetoOrigem)}"><i data-lucide="arrow-left"></i>Voltar ao projeto</button>`
            : `<button class="btn-text back-button company-portfolio-back" type="button" data-navigate="freelancers"><i data-lucide="arrow-left"></i>Voltar aos talentos</button>`;

    const experiences = Array.isArray(value("experiencias", [])) ? value("experiencias", []) : [];
    const externalProjects = Array.isArray(value("projetosExternos", [])) ? value("projetosExternos", []) : [];
    const education = Array.isArray(value("formacao", [])) ? value("formacao", []) : [];
    const courses = Array.isArray(value("cursos", [])) ? value("cursos", []) : [];
    const completions = carregarDados("vexa_conclusoes", []).filter(item => Number(item.freelancerId) === Number(id) && item.status === "concluido");

    const experienceContent = experiences.map(item => {
        const title = portfolioText(item.cargo);
        const employer = portfolioText(item.empresa);
        const dates = [portfolioText(item.inicio), item.atual ? "Atual" : portfolioText(item.fim)].filter(Boolean).join(" — ");
        const description = portfolioText(item.descricao);
        if (!title && !employer && !dates && !description) return "";
        return `<article class="company-portfolio-item">${title ? `<h3>${escapePortfolioCompany(title)}</h3>` : ""}${employer ? `<p>${escapePortfolioCompany(employer)}</p>` : ""}${dates ? `<small>${escapePortfolioCompany(dates)}</small>` : ""}${description ? `<p>${escapePortfolioCompany(description)}</p>` : ""}</article>`;
    }).join("");
    const externalContent = externalProjects.map(item => {
        const title = portfolioText(item.titulo);
        const description = portfolioText(item.descricao);
        const tools = portfolioText(item.tecnologias);
        const url = portfolioExternalUrl(item.link);
        if (!title && !description && !tools && !url) return "";
        return `<article class="company-portfolio-item">${title ? `<h3>${escapePortfolioCompany(title)}</h3>` : ""}${description ? `<p>${escapePortfolioCompany(description)}</p>` : ""}${tools ? `<small>${escapePortfolioCompany(tools)}</small>` : ""}${url ? `<a href="${escapePortfolioCompany(url)}" target="_blank" rel="noopener noreferrer">Abrir projeto externo</a>` : ""}</article>`;
    }).join("");
    const completionContent = completions.map(item => {
        const title = portfolioText(item.projectName);
        const company = portfolioText(item.company);
        const category = portfolioText(item.category);
        const description = portfolioText(item.description);
        const completedAt = portfolioText(item.completedAt);
        if (!title && !company && !category && !description && !completedAt) return "";
        return `<article class="company-portfolio-item">${title ? `<h3>${escapePortfolioCompany(title)}</h3>` : ""}${[company, category].filter(Boolean).length ? `<p>${escapePortfolioCompany([company, category].filter(Boolean).join(" · "))}</p>` : ""}${description ? `<p>${escapePortfolioCompany(description)}</p>` : ""}${completedAt ? `<small>Conclu&iacute;do em ${escapePortfolioCompany(new Date(completedAt).toLocaleDateString("pt-BR"))}</small>` : ""}</article>`;
    }).join("");
    const educationContent = education.map(item => {
        const title = portfolioText(item.curso);
        const institution = portfolioText(item.instituicao);
        const level = portfolioText(item.nivel);
        const dates = [portfolioText(item.inicio), portfolioText(item.fim)].filter(Boolean).join(" — ");
        if (!title && !institution && !level && !dates) return "";
        return `<article class="company-portfolio-item">${title ? `<h3>${escapePortfolioCompany(title)}</h3>` : ""}${[institution, level].filter(Boolean).length ? `<p>${escapePortfolioCompany([institution, level].filter(Boolean).join(" · "))}</p>` : ""}${dates ? `<small>${escapePortfolioCompany(dates)}</small>` : ""}</article>`;
    }).join("");
    const courseContent = courses.map(item => {
        const title = portfolioText(item.nome);
        const institution = portfolioText(item.instituicao);
        const date = portfolioText(item.data);
        const url = portfolioExternalUrl(item.link);
        if (!title && !institution && !date && !url) return "";
        return `<article class="company-portfolio-item">${title ? `<h3>${escapePortfolioCompany(title)}</h3>` : ""}${[institution, date].filter(Boolean).length ? `<p>${escapePortfolioCompany([institution, date].filter(Boolean).join(" · "))}</p>` : ""}${url ? `<a href="${escapePortfolioCompany(url)}" target="_blank" rel="noopener noreferrer">Abrir certifica&ccedil;&atilde;o</a>` : ""}</article>`;
    }).join("");

    const application = candidaturaOrigem
        ? carregarDados("vexa_candidaturas", []).find(item => item.applicationId === String(candidaturaOrigem))
        : null;
    const portfolioConversation = application
        ? `<button class="btn-secondary" data-conversation="${Number(id)}" data-conversation-project="${Number(application.projectId)}" data-conversation-application="${escapePortfolioCompany(application.applicationId)}"><i data-lucide="message-circle"></i>Abrir conversa desta candidatura</button>`
        : `<button class="btn-secondary" data-conversation="${Number(id)}"><i data-lucide="message-circle"></i>Entrar em contato</button>`;

    workspace.innerHTML = `${backButton}
        <section class="form-panel talent-profile company-portfolio-view">
            <header class="company-portfolio-identity">
                <div class="freelancer-avatar large-avatar company-portfolio-avatar">${picture}</div>
                <div><span class="company-portfolio-id">Freelancer VEXA · ID ${Number(id)}</span><h1>${escapePortfolioCompany(name)}</h1>${profession ? `<p class="company-portfolio-profession">${escapePortfolioCompany(profession)}</p>` : ""}${location ? `<p class="company-portfolio-location"><i data-lucide="map-pin"></i>${escapePortfolioCompany(location)}</p>` : ""}</div>
            </header>
            ${headline ? `<p class="company-portfolio-headline">${escapePortfolioCompany(headline)}</p>` : ""}
            ${portfolioSection("Apresenta&ccedil;&atilde;o profissional", about ? `<p>${escapePortfolioCompany(about)}</p>` : "")}
            ${portfolioSection("Habilidades", skills.length ? `<div class="skills">${skills.map(skill => `<span class="skill-tag">${escapePortfolioCompany(skill)}</span>`).join("")}</div>` : "")}
            ${portfolioSection("Experi&ecirc;ncia profissional", experienceContent)}
            ${portfolioSection("Projetos conclu&iacute;dos no VEXA", completionContent)}
            ${portfolioSection("Projetos externos", externalContent)}
            ${portfolioSection("Forma&ccedil;&atilde;o acad&ecirc;mica", educationContent)}
            ${portfolioSection("Cursos e certifica&ccedil;&otilde;es", courseContent)}
            ${portfolioSection("Avaliações recebidas", window.VexaReviews?.summaryHtml("freelancer", Number(id)) || '<p class="rating-empty">Ainda não possui avaliações.</p>')}
            <div id="companyPortfolioResume" data-freelancer-id="${Number(id)}"></div>
            <div class="company-portfolio-actions">${portfolioConversation}</div>
        </section>`;

    atualizarIcones();
    animarTela();
    carregarCurriculoPortfolioEmpresa(id);
    window.scrollTo(0, 0);
}


/* ==================================================
   18. PERFIL EMPRESARIAL
   ================================================== */

function renderizarPerfil() {

    workspace.innerHTML = `

        <section class="welcome">

            <div>

                <span class="eyebrow">

                    CONFIGURAÇÕES

                </span>


                <h1>Minha empresa.</h1>


                <p>

                    Personalize seu perfil na VEXA.

                </p>

            </div>

        </section>



        <form class="form-panel" id="company-form">

            <div class="freelancer-avatar large-avatar">

                ${protegerTexto(
                    (empresa.nome || "Empresa")[0].toUpperCase()
                )}

            </div>



            <div class="form-group">

                <label for="company-name">

                    Nome da empresa

                </label>


                <input
                    id="company-name"
                    name="nome"
                    value="${protegerTexto(empresa.nome)}"
                    required
                >

            </div>



            <div class="form-group">

                <label for="company-email">

                    E-mail empresarial

                </label>


                <input
                    id="company-email"
                    name="email"
                    type="email"
                    placeholder="contato@empresa.com"
                    value="${protegerTexto(empresa.email)}"
                >

            </div>



            <div class="form-group">

                <label for="company-sector">

                    Segmento

                </label>


                <input
                    id="company-sector"
                    name="segmento"
                    placeholder="Ex.: Tecnologia"
                    value="${protegerTexto(empresa.segmento)}"
                >

            </div>



            <div class="form-group">

                <label for="company-description">

                    Sobre a empresa

                </label>


                <textarea
                    id="company-description"
                    name="descricao"
                    placeholder="Conte um pouco sobre sua empresa..."
                >${protegerTexto(empresa.descricao)}</textarea>

            </div>



            <button class="btn-primary" type="submit">

                <i data-lucide="save"></i>

                Salvar alterações

            </button>



            <p
                class="feedback"
                id="profile-feedback"
                role="status"
            ></p>

        </form>

        <section class="form-panel reputation-panel" aria-labelledby="companyRatingsTitle">
            <h2 id="companyRatingsTitle">Avaliações recebidas</h2>
            ${window.VexaReviews?.summaryHtml("company", empresa.empresaId || "technova") || '<p class="rating-empty">Ainda não possui avaliações.</p>'}
        </section>

    `;

}



/* ==================================================
   19. CHAT FLUTUANTE
   ================================================== */

function definirChat(aberto) {

    if (!chatWindow || !chatToggle) return;


    chatWindow.hidden = !aberto;


    chatToggle.setAttribute(

        "aria-expanded",

        String(aberto)

    );


}


chatToggle?.addEventListener("click", () => {

    definirChat(chatWindow.hidden);


    if (!chatWindow.hidden) {

        listarConversas();

    }

});


closeChat?.addEventListener("click", () => {

    definirChat(false);

});



/* ==================================================
   20. LISTA DE CONVERSAS
   ================================================== */

function listarConversas() {

    if (!chatConversationList) return;


    const chavesMensagens = Object.keys(mensagens);
    const contatos = chavesMensagens.flatMap(chave => {
        if (/^\d+$/.test(chave) && chavesMensagens.some(item => item.startsWith(`freelancer:${chave}:`))) return [];
        const id = Number(chave.match(/^freelancer:(\d+):/)?.[1] || chave);
        const freelancer = freelancers.find(item => item.id === id);
        return freelancer && Array.isArray(mensagens[chave]) ? [{ freelancer, chave }] : [];
    });


    chatConversationList.innerHTML = contatos.map(({ freelancer, chave }) => {

        const historico = mensagens[chave] || [];

        const ultima = historico[historico.length - 1];


        return `

            <button
                class="conversation"
                data-conversation="${freelancer.id}"
                data-conversation-key="${protegerTexto(chave)}"
                data-conversation-project="${historico.at(-1)?.projectId || chave.match(/:project:([^:]+)/)?.[1] || 1}"
                data-conversation-application="${protegerTexto(historico.at(-1)?.applicationId || chave.match(/:application:(.+)$/)?.[1] || 'proposta-1-1')}"
            >

                <div class="freelancer-avatar">

                    ${freelancer.iniciais}

                </div>


                <div class="business-conversation-copy">

                    <strong>${freelancer.nome} · ${protegerTexto(historico.at(-1)?.projectName || `Projeto ${historico.at(-1)?.projectId || chave.match(/:project:([^:]+)/)?.[1] || 1}`)}</strong>


                    <p>

                        ${protegerTexto(
                            ultima?.texto || "Nova conversa"
                        )}

                    </p>
                    <small>${protegerTexto(historico.at(-1)?.timestamp ? new Date(historico.at(-1).timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "")}</small>

                </div>

                ${getNotificationsEmpresa().some(notification => notification.conversationKey === chave && !notification.read) ? '<span class="business-unread-dot" aria-label="Mensagens não lidas"></span>' : ''}

            </button>

                `;

    }).join("");



    if (!contatos.length) {

        chatConversationList.innerHTML = `

            <div class="chat-empty">

                <i data-lucide="message-circle"></i>

                <h3>Nenhuma conversa</h3>

                <p>

                    Encontre um talento e inicie uma conversa.

                </p>

            </div>

        `;

    }


    chatConversationList.querySelectorAll("[data-conversation-key]").forEach(item => {
        item.classList.toggle("active", item.dataset.conversationKey === conversaAtualChave);
    });
    atualizarIcones();

}



/* ==================================================
   21. CONVERSA INDIVIDUAL
   ================================================== */

function abrirConversa(id, projetoId = null, candidaturaId = null) {

    const freelancer = freelancers.find(

        item => item.id === id

    );


    if (!freelancer || !chatContent) return;


    definirChat(true);


    if (id === 1 && !projetoId) {
        projetoId = 1;
        candidaturaId = "proposta-1-1";
    }

    conversaAtualProjeto = projetoId;
    conversaAtualCandidatura = candidaturaId || projetoId;
    conversaAtualChave = chaveConversaEmpresarial(id, projetoId, candidaturaId);
    marcarNotificacoesEmpresaLidas(conversaAtualChave);

    if (!mensagens[conversaAtualChave]) {
        mensagens[conversaAtualChave] = dadosConversaEmpresarial(conversaAtualChave, id);
        if (!mensagens[conversaAtualChave]) mensagens[conversaAtualChave] = [];
    }


    chatContent.innerHTML = `

        <button class="btn-text" id="back-chat">

            <i data-lucide="arrow-left"></i>

            Conversas

        </button>



        <header class="business-chat-conversation-header">
            <h3 class="conversation-name">${freelancer.nome}</h3>
            <p>Projeto ${protegerTexto(conversaAtualProjeto)} <span aria-hidden="true">·</span> Candidatura ${protegerTexto(conversaAtualCandidatura)}</p>
        </header>



        <div class="message-list">

            ${mensagens[conversaAtualChave].map(mensagem => `

                <div class="message ${(mensagem.senderId ? mensagem.senderId === "empresa:technova" : mensagem.remetente === "empresa" || mensagem.enviada === true) ? "sent" : "received"}">

                    ${protegerTexto(mensagem.texto)}

                </div>

            `).join("")}

        </div>



        <form class="message-form" data-chat="${id}">

            <input
                name="mensagem"
                aria-label="Mensagem"
                placeholder="Escreva uma mensagem..."
                autocomplete="off"
                required
            >


            <button
                class="btn-primary"
                type="submit"
                aria-label="Enviar mensagem"
            >

                <i data-lucide="send"></i>

            </button>

        </form>

    `;


    atualizarIcones();


    chatContent.scrollTop = chatContent.scrollHeight;
    listarConversas();
    chatWindow.classList.add("conversation-open");

}



/* ==================================================
   22. RESPOSTAS AUTOMÁTICAS
   ================================================== */

function responderAutomaticamente(id) {
    void id;
}



/* ==================================================
   23. NOTIFICAÇÕES PERSONALIZADAS
   ================================================== */

function mostrarNotificacao(texto) {

    document.querySelector(".toast")?.remove();


    const notificacao = document.createElement("div");

    notificacao.className = "toast";

    notificacao.setAttribute("role", "status");


    notificacao.innerHTML = `

        <i data-lucide="check-circle"></i>

        <span>${protegerTexto(texto)}</span>

    `;


    document.body.appendChild(notificacao);


    atualizarIcones();


    setTimeout(() => {

        notificacao.remove();

    }, 4000);

}



/* ==================================================
   24. MODAL DE CONFIRMAÇÃO
   ================================================== */

function abrirModal(titulo, descricao, detalhes, confirmar, rotuloVoltar = "Cancelar", rotuloConfirmar = "Confirmar") {

    if (document.querySelector(".modal-overlay")) return;


    const focoAnterior = document.activeElement;


    const modal = document.createElement("div");

    modal.className = "modal-overlay";


    modal.innerHTML = `

        <section
            class="vexa-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
        >

            <div class="modal-icon">

                <i data-lucide="handshake"></i>

            </div>



            <h2 id="modal-title">

                ${protegerTexto(titulo)}

            </h2>



            <p class="modal-description">

                ${protegerTexto(descricao)}

            </p>



            <div class="modal-details">

                <span>Projeto selecionado</span>

                <strong>${protegerTexto(detalhes)}</strong>

            </div>



            <div class="modal-actions">

                <button
                    class="btn-secondary"
                    id="cancel-modal"
                >

                    ${protegerTexto(rotuloVoltar)}

                </button>



                <button
                    class="btn-primary"
                    id="confirm-modal"
                >

                    ${protegerTexto(rotuloConfirmar)}

                </button>

            </div>

        </section>

    `;


    document.body.appendChild(modal);


    atualizarIcones();


    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";



    function fecharModal() {

        document.removeEventListener("keydown", controlarTeclado);

        document.body.style.overflow = overflowAnterior;

        modal.remove();


        if (focoAnterior?.isConnected) {

            focoAnterior.focus();

        }

    }



    function controlarTeclado(evento) {

        if (evento.key === "Escape") {

            fecharModal();

        }


        if (evento.key === "Tab") {

            const primeiro = modal.querySelector("#cancel-modal");

            const ultimo = modal.querySelector("#confirm-modal");


            if (evento.shiftKey && document.activeElement === primeiro) {

                evento.preventDefault();

                ultimo.focus();

            } else if (!evento.shiftKey && document.activeElement === ultimo) {

                evento.preventDefault();

                primeiro.focus();

            }

        }

    }



    document.addEventListener("keydown", controlarTeclado);



    modal.querySelector("#cancel-modal").onclick = fecharModal;



    modal.querySelector("#confirm-modal").onclick = () => {

        fecharModal();

        confirmar();

    };



    modal.addEventListener("click", evento => {

        if (evento.target === modal) {

            fecharModal();

        }

    });



    modal.querySelector("#cancel-modal").focus();

}



/* ==================================================
   25. CONTRATAÇÃO DEMONSTRATIVA
   ================================================== */

function notificarFreelancerSobreCandidatura(candidatura, status) {
    notificarStatusCandidatura(candidatura, status);
    return;
    if (Number(candidatura.freelancerId) !== 1) return;
    const notifications = getNotificationsEmpresa();
    const notificationId = `application-status-${candidatura.applicationId}-${candidatura.statusClass}`;
    if (notifications.some(item => item.id === notificationId)) return;
    const mensagem = status === "accepted" ? "Sua candidatura foi aprovada." : "Sua candidatura não foi selecionada.";
    notifications.unshift({
        id: notificationId,
        type: "application-status",
        recipient: "freelancer:1",
        sender: "TechNova",
        projectId: candidatura.projectId,
        projectName: candidatura.projectName || candidatura.title,
        applicationId: candidatura.applicationId,
        preview: `${mensagem} Projeto: ${candidatura.projectName || candidatura.title}.`,
        timestamp: candidatura.reviewedAt || new Date().toISOString(),
        read: false
    });
    saveNotificationsEmpresa(notifications);
}

function atualizarStatusCandidaturasProjeto(projectId, acceptedFreelancerId) {
    const candidaturas = carregarDados("vexa_candidaturas", []);
    if (!Array.isArray(candidaturas)) return;
    const atualizadas = [];
    candidaturas.forEach(candidatura => {
        if (Number(candidatura.projectId) !== Number(projectId) || !["pending", "reviewing"].includes(candidatura.statusClass || "pending")) return;
        const statusClass = Number(candidatura.freelancerId) === Number(acceptedFreelancerId) ? "accepted" : "rejected";
        candidatura.status = statusClass === "accepted" ? "Aprovada" : "Não selecionada";
        candidatura.statusClass = statusClass;
        candidatura.reviewedAt = new Date().toISOString();
        atualizadas.push({ candidatura: { ...candidatura }, statusClass });
    });
    if (!atualizadas.length) return;
    localStorage.setItem("vexa_candidaturas", JSON.stringify(candidaturas));
    atualizadas.forEach(({ candidatura, statusClass }) => notificarFreelancerSobreCandidatura(candidatura, statusClass));
}

function atualizarStatusCandidatura(projectId, freelancerId, statusClass) {
    const candidaturas = carregarDados("vexa_candidaturas", []);
    if (!Array.isArray(candidaturas)) return false;
    const candidatura = candidaturas.find(item =>
        Number(item.projectId) === Number(projectId) && Number(item.freelancerId) === Number(freelancerId)
    );
    if (!candidatura || !["pending", "reviewing"].includes(candidatura.statusClass || "pending")) return false;
    candidatura.statusClass = statusClass;
    candidatura.status = statusClass === "accepted" ? "Aprovada" : "Não selecionada";
    candidatura.reviewedAt = new Date().toISOString();
    localStorage.setItem("vexa_candidaturas", JSON.stringify(candidaturas));
    notificarFreelancerSobreCandidatura({ ...candidatura }, statusClass);
    return true;
}

function aceitarProposta(projetoId, freelancerId) {

    const projeto = projetos.find(

        item => item.id === projetoId

    );


    const freelancer = freelancers.find(

        item => item.id === freelancerId

    );


    if (!projeto || !freelancer || projeto.contratado || !["Aberto para candidaturas", "Em seleção"].includes(projeto.status)) return;



    abrirModal(

        "Aceitar proposta?",

        "Você está prestes a aceitar a proposta de " +
        freelancer.nome + ".",

        projeto.nome,

        () => {

            const actualApplication = carregarDados("vexa_candidaturas", []).find(item => Number(item.projectId) === Number(projetoId) && Number(item.freelancerId) === Number(freelancerId));
            if (actualApplication) {
                if (projeto.responsavelId && Number(projeto.responsavelId) !== Number(freelancerId)) { aprovarCandidatura(actualApplication.applicationId); return; }
                if (!alterarStatusCandidatura(actualApplication.applicationId, "accepted")) return;
            } else {
                if (projeto.responsavelId && Number(projeto.responsavelId) !== Number(freelancerId)) return;
                projeto.responsavelId = Number(freelancerId);
                projeto.responsavelCandidaturaId = `proposta-${projeto.id}-${freelancerId}`;
                if (projeto.status === "Aberto para candidaturas") projeto.status = "Em seleção";
            }

            salvarDados();


            abrirProjeto(projetoId);


            mostrarNotificacao(

                "Proposta aceita com sucesso!"

            );

        }

    );

}

function iniciarProjetoComResponsavel(projectId, freelancerId, applicationId) {
    const project = projetos.find(item => Number(item.id) === Number(projectId));
    const application = carregarDados("vexa_candidaturas", []).find(item => item.applicationId === applicationId && Number(item.projectId) === Number(projectId) && Number(item.freelancerId) === Number(freelancerId));
    if (!project || normalizarTexto(project.status) !== "em selecao" || Number(project.responsavelId) !== Number(freelancerId) || project.responsavelCandidaturaId !== applicationId || project.contratado || !application || Number(application.freelancerId) !== Number(freelancerId) || application.statusClass !== "accepted") return false;
    project.status = "Em andamento";
    project.contratado = Number(freelancerId);
    project.recebendoCandidaturas = false;
    project.iniciadoEm = new Date().toISOString();
    salvarDados();
    const notifications = getNotificationsEmpresa();
    const id = `project-status-${project.id}-${application.applicationId}-started`;
    if (!notifications.some(item => item.id === id)) {
        notifications.unshift({ id, type: "project-status", recipient: `freelancer:${freelancerId}`, sender: "TechNova", projectId: project.id, projectName: project.nome, applicationId: application.applicationId, conversationKey: `freelancer:${freelancerId}:project:${project.id}:application:${application.applicationId}`, status: "Em andamento", preview: `O trabalho foi iniciado no projeto: ${project.nome}.`, timestamp: project.iniciadoEm, read: false });
        saveNotificationsEmpresa(notifications);
    }
    abrirProjeto(project.id);
    return true;
}

function cancelarPropostaAceita(applicationId) {
    const applications = carregarDados("vexa_candidaturas", []);
    const application = applications.find(item => item.applicationId === applicationId);
    if (!application || application.statusClass !== "accepted") return false;
    const project = projetos.find(item => Number(item.id) === Number(application.projectId));
    if (!project || !["em selecao", "em andamento"].includes(normalizarTexto(project.status || "")) || Number(project.responsavelId || project.contratado) !== Number(application.freelancerId) || project.responsavelCandidaturaId !== application.applicationId) return false;

    const cancelledAt = new Date().toISOString();
    project.historicoResponsaveis ||= [];
    if (!project.historicoResponsaveis.some(item => item.applicationId === application.applicationId)) {
        project.historicoResponsaveis.push({
            freelancerId: Number(application.freelancerId),
            freelancerName: freelancers.find(item => Number(item.id) === Number(application.freelancerId))?.nome || application.freelancerName || "Freelancer",
            applicationId: application.applicationId,
            iniciadoEm: project.iniciadoEm || null,
            encerradoEm: cancelledAt,
            motivo: "proposta-cancelada-pela-empresa"
        });
    }
    project.responsavelAnteriorId = Number(application.freelancerId);
    project.responsavelAnteriorCandidaturaId = application.applicationId;
    project.responsavelId = null;
    project.responsavelCandidaturaId = null;
    project.contratado = null;
    project.iniciadoEm = null;
    project.status = "Em seleção";
    project.recebendoCandidaturas = true;
    project.atualizadoEm = cancelledAt;

    application.previousStatusClass = "accepted";
    application.statusClass = "proposal-cancelled";
    application.status = "Proposta cancelada";
    application.proposalCancelledAt = cancelledAt;
    application.responsavelAtual = false;
    localStorage.setItem("vexa_candidaturas", JSON.stringify(applications));
    salvarDados();
    notificarStatusCandidatura(application, "proposal-cancelled");
    abrirProjeto(project.id);
    return true;
}

function encerrarParceria(applicationId) {
    const applications = carregarDados("vexa_candidaturas", []);
    const application = applications.find(item => item.applicationId === applicationId);
    const project = application && projetos.find(item => Number(item.id) === Number(application.projectId));
    const projectStatus = normalizarTexto(project?.status || "");
    if (!application || !project || !parceriaAtiva(application, project) || ["concluido", "cancelado"].includes(projectStatus)) return false;

    const endedAt = new Date().toISOString();
    project.historicoResponsaveis ||= [];
    if (!project.historicoResponsaveis.some(item => item.applicationId === application.applicationId)) {
        project.historicoResponsaveis.push({
            freelancerId: Number(application.freelancerId),
            freelancerName: freelancers.find(item => Number(item.id) === Number(application.freelancerId))?.nome || application.freelancerName || "Freelancer",
            applicationId: application.applicationId,
            iniciadoEm: project.iniciadoEm || null,
            encerradoEm: endedAt,
            motivo: "parceria-encerrada-pela-empresa"
        });
    }

    project.responsavelAnteriorId = Number(application.freelancerId);
    project.responsavelAnteriorCandidaturaId = application.applicationId;
    project.responsavelId = null;
    project.responsavelCandidaturaId = null;
    project.contratado = null;
    project.iniciadoEm = null;
    project.status = "Aberto para candidaturas";
    project.recebendoCandidaturas = true;
    project.propostas = applications.filter(item => Number(item.projectId) === Number(project.id)).length;
    project.reabertoEm = endedAt;
    project.atualizadoEm = endedAt;

    application.previousStatusClass = "accepted";
    application.statusClass = "partnership-ended";
    application.status = "Parceria encerrada";
    application.partnershipEndedAt = endedAt;
    application.reviewedAt = endedAt;
    application.responsavelAtual = false;
    localStorage.setItem("vexa_candidaturas", JSON.stringify(applications));
    salvarDados();
    notificarStatusCandidatura(application, "partnership-ended");
    return true;
}

function alterarStatusProjeto(projectId, status) {
    const project = projetos.find(item => Number(item.id) === Number(projectId));
    const allowed = { "Aberto para candidaturas": ["Em seleção"], "Em seleção": ["Aberto para candidaturas"] };
    if (!project || !allowed[project.status]?.includes(status)) return false;
    project.status = status;
    project.recebendoCandidaturas = status === "Aberto para candidaturas";
    project.atualizadoEm = new Date().toISOString();
    salvarDados(); abrirProjeto(project.id); return true;
}

function cancelarProjeto(projectId) {
    const project = projetos.find(item => Number(item.id) === Number(projectId));
    if (!project || ["Concluído", "Cancelado"].includes(project.status)) return false;
    const cancelledAt = new Date().toISOString();
    const previousFreelancerId = Number(project.responsavelId || project.contratado) || null;
    const previousApplicationId = project.responsavelCandidaturaId || (previousFreelancerId ? `proposta-${project.id}-${previousFreelancerId}` : null);
    const applications = carregarDados("vexa_candidaturas", []);
    const previousApplication = previousApplicationId && (applications.find(item => item.applicationId === previousApplicationId && Number(item.projectId) === Number(project.id)) || applications.find(item => Number(item.projectId) === Number(project.id) && Number(item.freelancerId) === previousFreelancerId));
    if (previousFreelancerId) {
        project.historicoResponsaveis ||= [];
        if (!project.historicoResponsaveis.some(item => Number(item.freelancerId) === previousFreelancerId && item.applicationId === previousApplicationId)) {
            project.historicoResponsaveis.push({ freelancerId: previousFreelancerId, freelancerName: freelancers.find(item => Number(item.id) === previousFreelancerId)?.nome || "Freelancer", applicationId: previousApplicationId, encerradoEm: cancelledAt, motivo: "cancelamento-do-projeto" });
        }
    }
    if (previousApplication && previousApplication.statusClass === "accepted") {
        previousApplication.previousStatusClass = "accepted";
        previousApplication.statusClass = "selection-ended";
        previousApplication.status = "Seleção encerrada";
        previousApplication.selectionEndedAt = cancelledAt;
        previousApplication.selectionEndedReason = "project-cancelled";
        previousApplication.responsavelAtual = false;
        localStorage.setItem("vexa_candidaturas", JSON.stringify(applications));
    }
    project.responsavelAnteriorId = previousFreelancerId;
    project.responsavelAnteriorCandidaturaId = previousApplicationId;
    project.responsavelId = null;
    project.responsavelCandidaturaId = null;
    project.contratado = null;
    project.recebendoCandidaturas = false;
    project.status = "Cancelado";
    project.canceladoEm = cancelledAt;
    project.atualizadoEm = cancelledAt;
    salvarDados();
    const notifications = getNotificationsEmpresa();
    if (previousFreelancerId) {
        const id = `project-status-${project.id}-${previousApplicationId}-selection-ended`;
        if (!notifications.some(item => item.id === id)) notifications.unshift({ id, type: "project-status", recipient: `freelancer:${previousFreelancerId}`, sender: "TechNova", projectId: project.id, projectName: project.nome, applicationId: previousApplicationId, status: "Seleção encerrada", preview: `A seleção para ${project.nome} foi encerrada devido ao cancelamento do projeto. A conversa e o histórico foram preservados.`, timestamp: cancelledAt, read: false });
    }
    const applicantIds = [...new Set(applications.filter(item => Number(item.projectId) === Number(project.id)).map(item => Number(item.freelancerId)).filter(id => id && id !== previousFreelancerId))];
    applicantIds.forEach(freelancerId => {
        const id = `project-status-${project.id}-freelancer-${freelancerId}-cancelled`;
        if (!notifications.some(item => item.id === id)) notifications.unshift({ id, type: "project-status", recipient: `freelancer:${freelancerId}`, sender: "TechNova", projectId: project.id, projectName: project.nome, status: "Cancelado", preview: `O projeto ${project.nome} foi cancelado. O histórico da candidatura foi preservado.`, timestamp: cancelledAt, read: false });
    });
    if (previousFreelancerId || applicantIds.length) saveNotificationsEmpresa(notifications);
    abrirProjeto(project.id); return true;
}

function reabrirProjeto(projectId) {
    const project = projetos.find(item => Number(item.id) === Number(projectId));
    if (!project || project.status !== "Cancelado") return false;
    project.status = "Em seleção";
    project.recebendoCandidaturas = true;
    project.responsavelId = null;
    project.responsavelCandidaturaId = null;
    project.contratado = null;
    delete project.canceladoEm;
    project.reabertoEm = new Date().toISOString();
    project.atualizadoEm = project.reabertoEm;
    salvarDados();
    const previousFreelancerId = Number(project.responsavelAnteriorId) || null;
    if (previousFreelancerId) {
        const notifications = getNotificationsEmpresa();
        const notificationId = `project-status-${project.id}-${project.responsavelAnteriorCandidaturaId || previousFreelancerId}-reopened-${project.reabertoEm}`;
        if (!notifications.some(item => item.id === notificationId)) {
            notifications.unshift({ id: notificationId, type: "project-status", recipient: `freelancer:${previousFreelancerId}`, sender: "TechNova", projectId: project.id, projectName: project.nome, applicationId: project.responsavelAnteriorCandidaturaId, status: "Reaberto", preview: `O projeto ${project.nome} foi reaberto e voltou ao processo de seleção.`, timestamp: project.reabertoEm, read: false });
            saveNotificationsEmpresa(notifications);
        }
    }
    abrirProjeto(project.id);
    return true;
}

function rejeitarCandidatura(projetoId, freelancerId) {
    const projeto = projetos.find(item => Number(item.id) === Number(projetoId));
    const freelancer = freelancers.find(item => Number(item.id) === Number(freelancerId));
    if (!projeto || !freelancer || projeto.contratado) return;
    const candidature = carregarDados("vexa_candidaturas", []).find(item => Number(item.projectId) === Number(projetoId) && Number(item.freelancerId) === Number(freelancerId));
    if (!candidature) return;
    abrirModal("Recusar candidatura?", `A candidatura de ${freelancer.nome} sera marcada como recusada.`, projeto.nome, () => {
        if (!alterarStatusCandidatura(candidature.applicationId, "rejected")) return;
        abrirProjeto(projetoId);
        mostrarNotificacao("Candidatura recusada.");
    });
}



/* ==================================================
   26. EVENTOS DOS BOTÕES
   ================================================== */

document.addEventListener("click", evento => {

    const botao = evento.target.closest("button");


    if (!botao || botao.disabled) return;

    if (botao.dataset.startProject) {
        const projectId = Number(botao.dataset.startProject), freelancerId = Number(botao.dataset.startFreelancer), applicationId = botao.dataset.startApplication;
        abrirModal("Iniciar projeto?", "O projeto passará para Em andamento com o profissional atualmente responsável. A candidatura e a conversa vinculadas serão mantidas.", "Início do trabalho", () => iniciarProjetoComResponsavel(projectId, freelancerId, applicationId));
        return;
    }
    if (botao.dataset.cancelProposal) {
        const applicationId = botao.dataset.cancelProposal;
        const application = carregarDados("vexa_candidaturas", []).find(item => item.applicationId === applicationId);
        const project = application && projetos.find(item => Number(item.id) === Number(application.projectId));
        if (!application || !project) return;
        const isOngoing = normalizarTexto(project.status || "") === "em andamento";
        const description = `${isOngoing ? "O projeto está em andamento. O cancelamento interromperá a execução com o profissional atual e devolverá o projeto à etapa de seleção.\n\n" : ""}A proposta aceita será cancelada e o profissional deixará de ser o responsável pelo projeto. O histórico da candidatura e da conversa será preservado. O projeto poderá voltar à etapa de seleção para que outro profissional seja escolhido.`;
        abrirModal("Cancelar proposta?", description, project.nome, () => cancelarPropostaAceita(applicationId), "Voltar", "Confirmar cancelamento");
        return;
    }
    if (botao.dataset.cancelPartnership) {
        const applicationId = botao.dataset.cancelPartnership;
        const application = carregarDados("vexa_candidaturas", []).find(item => item.applicationId === applicationId);
        const project = application && projetos.find(item => Number(item.id) === Number(application.projectId));
        if (!application || !project || !parceriaAtiva(application, project)) return;
        const ongoing = normalizarTexto(project.status || "") === "em andamento";
        const description = (ongoing ? "O projeto está em andamento. O cancelamento interromperá a execução com o profissional atual.\n\n" : "")
            + "A parceria com este profissional será encerrada e ele deixará de ser o responsável por este projeto. O histórico da candidatura e da conversa será preservado. O projeto voltará a ficar aberto para receber novas candidaturas, e você poderá selecionar outro profissional.";
        abrirModal("Cancelar parceria?", description, project.nome, () => {
            if (encerrarParceria(applicationId)) navegar("candidaturas");
        }, "Voltar", "Confirmar cancelamento");
        return;
    }
    if (botao.dataset.projectStatus) { alterarStatusProjeto(Number(botao.dataset.projectStatus), botao.dataset.nextStatus); return; }
    if (botao.dataset.editProject) {
        const project = projetos.find(item => Number(item.id) === Number(botao.dataset.editProject));
        if (project?.status === "Aberto para candidaturas") {
            renderizarNovoProjeto(); editingProjectId = Number(project.id);
            document.getElementById("project-name").value = project.nome || "";
            document.getElementById("project-category").value = project.categoria || "";
            document.getElementById("project-description").value = project.descricao || "";
            const submit = document.querySelector("#project-form button[type=submit]"); if (submit) submit.textContent = "Salvar alterações";
        }
        return;
    }
    if (botao.dataset.cancelProject) {
        const project = projetos.find(item => Number(item.id) === Number(botao.dataset.cancelProject));
        if (project) abrirModal("Cancelar projeto?", "Ao cancelar este projeto, ele ficar\u00e1 bloqueado. N\u00e3o ser\u00e1 mais poss\u00edvel editar suas informa\u00e7\u00f5es, receber candidaturas ou alterar o respons\u00e1vel.\n\nAs candidaturas, conversas e o hist\u00f3rico ser\u00e3o preservados.\n\nVoc\u00ea poder\u00e1 reabrir o projeto posteriormente, iniciando uma nova sele\u00e7\u00e3o de profissionais.", project.nome, () => cancelarProjeto(project.id), "Voltar", "Confirmar cancelamento");
        return;
    }
    if (botao.dataset.reopenProject) {
        const project = projetos.find(item => Number(item.id) === Number(botao.dataset.reopenProject));
        if (project) abrirModal("Reabrir projeto?", "O projeto voltar\u00e1 a receber candidaturas e poder\u00e1 passar por uma nova sele\u00e7\u00e3o de profissionais. O respons\u00e1vel anterior permanecer\u00e1 somente no hist\u00f3rico.", project.nome, () => reabrirProjeto(project.id), "Voltar", "Reabrir projeto");
        return;
    }

    if (botao.dataset.decideApplication) {
        if (botao.dataset.decideApplication === "accepted") aprovarCandidatura(botao.dataset.applicationId);
        else if (alterarStatusCandidatura(botao.dataset.applicationId, botao.dataset.decideApplication)) renderizarCandidaturas();
        return;
    }
    if (botao.dataset.reviewApplication) {
        const apps = carregarDados("vexa_candidaturas", []); const app = apps.find(item => item.applicationId === botao.dataset.reviewApplication);
        if (app && (app.statusClass || "pending") === "pending") { app.statusClass = "reviewing"; app.status = "Em análise"; app.reviewedAt = new Date().toISOString(); localStorage.setItem("vexa_candidaturas", JSON.stringify(apps)); renderizarCandidaturas(); }
        return;
    }

    if (botao.dataset.returnCandidatures) {
        voltarParaCandidaturas();
        return;
    }

    if (botao.dataset.downloadPortfolioResume) {
        baixarCurriculoPortfolioEmpresa(Number(botao.dataset.downloadPortfolioResume));
        return;
    }

    if (botao.dataset.applicationResume) {
        consultarCurriculoFreelancer();
        return;
    }

    if (botao.dataset.reviewApplication) {
        if (alterarStatusCandidatura(botao.dataset.reviewApplication, "reviewing")) renderizarCandidaturas();
        return;
    }

    if (botao.dataset.decideApplication) {
        const id = botao.dataset.applicationId;
        const decision = botao.dataset.decideApplication;
        const title = decision === "accepted" ? "Aprovar candidatura?" : "Recusar candidatura?";
        const app = carregarDados("vexa_candidaturas", []).find(item => item.applicationId === id);
        const person = freelancers.find(item => Number(item.id) === Number(app?.freelancerId));
        abrirModal(title, `${person?.nome || "Este freelancer"} — ${app?.projectName || app?.title || "projeto"}`, "Confirmação", () => {
            if (alterarStatusCandidatura(id, decision)) renderizarCandidaturas();
        });
        return;
    }

    if (botao.dataset.applicationProfile) {
        abrirPerfilFreelancer(Number(botao.dataset.applicationProfile), Number(botao.dataset.applicationProject), botao.dataset.applicationId);
        return;
    }

    if (botao.dataset.returnCandidatures) {
        voltarParaCandidaturas();
        return;
    }



    if (botao.id === "new-project") {

        renderizarNovoProjeto();

        return;

    }



    if (botao.id === "view-projects") {

        navegar("projetos");

        return;

    }



    if (botao.dataset.navigate) {

        navegar(botao.dataset.navigate);

        return;

    }



    if (botao.dataset.project) {

        abrirProjeto(Number(botao.dataset.project));

        return;

    }



    if (botao.dataset.freelancer) {

        abrirPerfilFreelancer(

            Number(botao.dataset.freelancer),

            Number(botao.dataset.returnProject) || null

        );

        return;

    }



    if (botao.dataset.conversation) {

        abrirConversa(
            Number(botao.dataset.conversation),
            Number(botao.dataset.conversationProject) || null,
            botao.dataset.conversationApplication || null
        );

        return;

    }



    if (botao.dataset.acceptProject) {

        aceitarProposta(

            Number(botao.dataset.acceptProject),

            Number(botao.dataset.acceptFreelancer)

        );

        return;

    }

    if (botao.dataset.rejectProject) {
        rejeitarCandidatura(Number(botao.dataset.rejectProject), Number(botao.dataset.rejectFreelancer));
        return;
    }



    if (botao.dataset.completeProject) {
        abrirModal("Marcar projeto concluído?", "A participação deste Freelancer será registrada como concluída.", "Conclusão do projeto", () => markProjectCompleted(Number(botao.dataset.completeProject), Number(botao.dataset.completeFreelancer)));
        return;
    }



    if (botao.id === "back-chat") {
        chatWindow.classList.remove("conversation-open");
        chatContent.innerHTML = `<div class="chat-empty"><i data-lucide="messages-square"></i><h3>Selecione uma conversa</h3><p>Escolha uma candidatura na lista.</p></div>`;
        listarConversas();
        atualizarIcones();

    }

});



/* ==================================================
   27. EVENTOS DOS FORMULÁRIOS
   ================================================== */

document.addEventListener("submit", evento => {

    const formulario = evento.target;

    if (formulario.matches?.("[data-review-form]")) {
        evento.preventDefault();
        const projectId = Number(formulario.dataset.projectId);
        const applicationId = formulario.dataset.applicationId;
        const application = carregarDados("vexa_candidaturas", []).find(item => item.applicationId === applicationId && Number(item.projectId) === projectId);
        const project = projetos.find(item => Number(item.id) === projectId);
        const companyId = String(empresa.empresaId || project?.empresaId || "technova");
        const eligible = project && application && normalizarTexto(project.status || "") === "concluido"
            && application.statusClass === "accepted"
            && Number(project.responsavelId || project.contratado) === Number(application.freelancerId)
            && project.responsavelCandidaturaId === application.applicationId
            && String(project.empresaId || "technova") === companyId;
        if (!eligible || !window.VexaReviews) { mostrarNotificacao("Este projeto não está elegível para avaliação."); return; }
        const result = window.VexaReviews.submit({
            projectId, applicationId, companyId, freelancerId: Number(application.freelancerId),
            reviewerType: "company", reviewerId: companyId, reviewerName: empresa.nome || "TechNova",
            targetType: "freelancer", targetId: Number(application.freelancerId), targetName: freelancers.find(item => Number(item.id) === Number(application.freelancerId))?.nome || "Freelancer",
            rating: formulario.elements.rating.value, comment: formulario.elements.comment.value,
            projectName: project.nome
        });
        mostrarNotificacao(result.ok ? "Avaliação enviada." : result.reason === "duplicate" ? "Esta avaliação já foi enviada." : "Selecione uma nota de 1 a 5.");
        if (result.ok) renderizarCandidaturas();
        return;
    }



    /* CADASTRO DE PROJETOS */

    if (formulario.id === "project-form") {

        evento.preventDefault();


        const dados = new FormData(formulario);

        const nome = dados.get("nome").trim();

        const descricao = dados.get("descricao").trim();

        const categoria = dados.get("categoria");


        if (!nome || !descricao || !categoria) return;

        if (editingProjectId) {
            const project = projetos.find(item => Number(item.id) === Number(editingProjectId));
            if (!project || project.status !== "Aberto para candidaturas") return;
            project.nome = nome; project.descricao = descricao; project.categoria = categoria; project.atualizadoEm = new Date().toISOString();
            editingProjectId = null; salvarDados(); abrirProjeto(project.id); mostrarNotificacao("Projeto atualizado com sucesso!"); return;
        }



        projetos.unshift({

            id: Date.now(),

            nome: nome,

            categoria: categoria,

            descricao: descricao,

            propostas: 0,

            status: "Aberto para candidaturas",
            empresaId: "technova",
            publicadoEm: new Date().toISOString(),

            icone: "briefcase-business"

        });



        salvarDados();


        navegar("projetos");


        mostrarNotificacao(

            "Projeto publicado com sucesso!"

        );


        return;

    }



    /* PERFIL EMPRESARIAL */

    if (formulario.id === "company-form") {

        evento.preventDefault();


        const dados = new FormData(formulario);


        empresa = { ...empresa, ...Object.fromEntries(dados) };
        empresa.nome = "TechNova";


        salvarDados();


        atualizarAvatar();


        const avatar = formulario.querySelector(".large-avatar");

        if (avatar) {

            avatar.textContent = empresa.nome[0].toUpperCase();

        }


        document.getElementById("profile-feedback").textContent =

            "Alterações salvas com sucesso!";



        mostrarNotificacao(

            "Perfil empresarial atualizado!"

        );


        return;

    }



    /* ENVIO DE MENSAGENS */

    if (formulario.dataset.chat) {

        evento.preventDefault();

        const dados = new FormData(formulario);
        const id = Number(formulario.dataset.chat);
        const texto = dados.get("mensagem")?.trim();
        if (!texto) return;

        enviarMensagemConversaEmpresarial(id, texto);
    }

});



/* ==================================================
   28. PESQUISA DE FREELANCERS
   ================================================== */

document.addEventListener("input", evento => {

    if (evento.target.id !== "freelancer-search") return;


    const busca = normalizarTexto(

        evento.target.value.trim()

    );



    const resultado = freelancers.filter(freelancer =>

        normalizarTexto(freelancer.nome).includes(busca) ||

        normalizarTexto(freelancer.especialidade).includes(busca) ||

        freelancer.habilidades.some(habilidade =>

            normalizarTexto(habilidade).includes(busca)

        )

    );



    listarFreelancers(resultado);

});



/* ==================================================
   29. ATALHOS DE TECLADO
   ================================================== */

document.addEventListener("keydown", evento => {

    if (document.querySelector(".modal-overlay")) return;


    if (evento.key === "Escape") {

        definirChat(false);

    }

});



/* ==================================================
   30. INICIALIZAÇÃO DA VEXA
   ================================================== */

atualizarAvatar();

definirChat(false);

navegar("inicio");


/* ==================================================
   31. AÇÕES DA NAVEGAÇÃO SUPERIOR
   ================================================== */

const headerNewProject = document.getElementById(
    "header-new-project"
);


const notificationButton = document.getElementById(
    "notification-button"
);


const notificationPanel = document.getElementById(
    "notification-panel"
);



/* PUBLICAR PROJETO */

headerNewProject?.addEventListener("click", () => {

    renderizarNovoProjeto();

});



/* ABRIR E FECHAR NOTIFICAÇÕES */

function definirNotificacoes(aberto) {

    if (!notificationPanel || !notificationButton) return;


    notificationPanel.hidden = !aberto;


    notificationButton.setAttribute(
        "aria-expanded",
        String(aberto)
    );


    if (aberto) {

        const ponto = document.querySelector(".bell-dot");

        if (ponto) {

            ponto.hidden = true;

        }

    }

}


notificationButton?.addEventListener("click", () => {

    definirNotificacoes(notificationPanel.hidden);

});



/* FECHAR AO CLICAR FORA */

document.addEventListener("click", evento => {

    if (!evento.target.closest(".notification-container")) {

        definirNotificacoes(false);

    }

});



/* FECHAR COM ESC */

document.addEventListener("keydown", evento => {

    if (evento.key === "Escape") {

        definirNotificacoes(false);

    }

});


/* FIM DAS AÇÕES DA NAVEGAÇÃO */


/* ==================================================
   FIM DO JAVASCRIPT — VEXA BUSINESS
   ================================================== */


let conversaAtualChave = null;
let conversaAtualProjeto = 1;
let conversaAtualCandidatura = "proposta-1-1";

function chaveConversaEmpresarial(freelancerId, projetoId = null, candidaturaId = null) {
    if (!projetoId) return String(freelancerId);
    return `freelancer:${freelancerId}:project:${projetoId}:application:${candidaturaId || projetoId}`;
}

function dadosConversaEmpresarial(key, freelancerId) {
    const historico = Array.isArray(mensagens[key]) ? mensagens[key] : [];
    const legado = String(freelancerId);
    if (key !== legado && Array.isArray(mensagens[legado]) && historico.length === 0) {
        mensagens[key] = mensagens[legado].map(mensagem => ({
            ...mensagem,
            freelancerId,
            projectId: conversaAtualProjeto,
            applicationId: conversaAtualCandidatura,
            remetente: mensagem.enviada ? "empresa" : "freelancer",
            senderId: mensagem.enviada ? "empresa:technova" : `freelancer:${freelancerId}`,
            destinatario: mensagem.enviada ? `freelancer:${freelancerId}` : "empresa",
            timestamp: mensagem.timestamp || mensagem.horario || ""
        }));
        salvarDados();
        return mensagens[key];
    }
    return historico;
}

function enviarMensagemConversaEmpresarial(id, texto) {
    if (id === 1) {
        conversaAtualProjeto = conversaAtualProjeto || 1;
        conversaAtualCandidatura = conversaAtualCandidatura || "proposta-1-1";
    }
    conversaAtualChave = chaveConversaEmpresarial(id, conversaAtualProjeto, conversaAtualCandidatura);
    if (!mensagens[conversaAtualChave]) mensagens[conversaAtualChave] = [];
    mensagens[conversaAtualChave].push({
        texto,
        enviada: true,
        remetente: "empresa",
        senderId: "empresa:technova",
        destinatario: `freelancer:${id}`,
        freelancerId: id,
        projectId: conversaAtualProjeto,
        applicationId: conversaAtualCandidatura,
        timestamp: new Date().toISOString(),
        company: "TechNova"
    });
    salvarDados();
    abrirConversa(id, conversaAtualProjeto, conversaAtualCandidatura);
}

window.addEventListener("storage", event => {
    if (event.key !== "vexa_mensagens") return;
    mensagens = carregarDados("vexa_mensagens", {});
    if (!chatWindow?.hidden && chatContent?.querySelector(".message-form") && conversaAtualChave) {
        abrirConversa(Number(chatContent.querySelector(".message-form").dataset.chat), conversaAtualProjeto, conversaAtualCandidatura);
    } else if (chatContent && !chatWindow?.hidden) {
        listarConversas();
    }
});

window.addEventListener("pageshow", () => { mensagens = carregarDados("vexa_mensagens", {}); });
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        mensagens = carregarDados("vexa_mensagens", {});
        if (conversaAtualChave) abrirConversa(1, conversaAtualProjeto, conversaAtualCandidatura);
    }
});

/* ==================================================
   32. CONTROLE DE CONCLUSÃO DE PROJETOS
   ================================================== */

const completionStorageKey = "vexa_conclusoes";

function getCompletions() {
    try {
        const completions = JSON.parse(localStorage.getItem(completionStorageKey) || "[]");
        return Array.isArray(completions) ? completions : [];
    } catch {
        return [];
    }
}

function markProjectCompleted(projectId, freelancerId) {
    const project = projetos.find(

        item => item.id === projectId

    );
    const freelancer = freelancers.find(

        item => item.id === freelancerId

    );


    if (!project || !freelancer || project.status !== "Em andamento" || Number(project.responsavelId || project.contratado) !== Number(freelancerId)) return;



    const completions = getCompletions();
    const applicationId = project.responsavelCandidaturaId || `proposta-${projectId}-${freelancerId}`;
    const exists = completions.some(item =>
        Number(item.projectId) === Number(projectId) && Number(item.freelancerId) === Number(freelancerId)
    );

    const completedAt = project.concluidoEm || new Date().toISOString();
    if (!exists) {
        completions.push({
            freelancerId,
            freelancerName: freelancer.nome,
            projectId,
            applicationId,
            projectName: project.nome,
            company: project.empresa || "TechNova",
            category: project.categoria,
            description: project.descricao,
            budget: project.orcamento ?? project.budget ?? null,
            status: "concluido",
            completedAt
        });
        localStorage.setItem(completionStorageKey, JSON.stringify(completions));
    }

    project.status = "Concluído";
    project.concluidoPor = freelancerId;
    project.concluidoEm = completedAt;
    salvarDados();
    const notifications = getNotificationsEmpresa();
    const notificationId = `project-status-${project.id}-${applicationId}-completed`;
    if (!notifications.some(item => item.id === notificationId)) {
        notifications.unshift({ id: notificationId, type: "project-status", recipient: `freelancer:${freelancerId}`, sender: "TechNova", projectId: project.id, projectName: project.nome, applicationId, status: "Concluído", preview: `A TechNova marcou o projeto como concluído: ${project.nome}.`, timestamp: completedAt, read: false });
        saveNotificationsEmpresa(notifications);
    }
}

/* ==================================================
   33. NOTIFICAÇÕES DE MENSAGENS PARA A EMPRESA
   ================================================== */

const notificationStorageKey = "vexa_notificacoes";

function getNotificationsEmpresa() {
    try {
        const data = JSON.parse(localStorage.getItem(notificationStorageKey) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveNotificationsEmpresa(notifications) {
    localStorage.setItem(notificationStorageKey, JSON.stringify(notifications));
}

function marcarNotificacoesEmpresaLidas(conversationKey) {
    const notifications = getNotificationsEmpresa();
    let changed = false;
    notifications.forEach(item => {
        if (item.recipient === "empresa" && item.conversationKey === conversationKey && !item.read) {
            item.read = true;
            changed = true;
        }
    });
    if (changed) saveNotificationsEmpresa(notifications);
    atualizarIndicadorNotificacoesEmpresa();
}

function addEmpresaMessageNotification(message, conversationKey) {
    if (message.remetente !== "freelancer" && message.senderId !== "freelancer:1") return;
    const notifications = getNotificationsEmpresa();
    const notificationId = `empresa-message-${conversationKey}-${message.timestamp || ""}-${message.texto}`;
    if (notifications.some(item => item.id === notificationId)) return;
    notifications.unshift({
        id: notificationId,
        recipient: "empresa",
        sender: "Mariana Costa",
        projectId: message.projectId,
        projectName: message.projectName || projetos.find(project => Number(project.id) === Number(message.projectId))?.nome || "",
        applicationId: message.applicationId,
        conversationKey,
        preview: message.texto,
        timestamp: message.timestamp || new Date().toISOString(),
        read: false
    });
    saveNotificationsEmpresa(notifications);
}

function syncEmpresaNotificationsFromStorage() {
    const data = (() => {
        try { return JSON.parse(localStorage.getItem("vexa_mensagens") || "{}"); }
        catch { return {}; }
    })();
    Object.entries(data).forEach(([key, messages]) => {
        if (!Array.isArray(messages)) return;
        messages.forEach(message => {
            if (message.remetente === "freelancer" || message.senderId === "freelancer:1") addEmpresaMessageNotification(message, key);
        });
    });
}

window.addEventListener("storage", event => {
    if (event.key === "vexa_candidaturas") {
        const candidaturas = carregarDados("vexa_candidaturas", []);
        for (const projeto of projetos.filter(item => Number(item.id) > 100)) {
            projeto.propostas = candidaturas.filter(item => Number(item.projectId) === Number(projeto.id)).length;
        }
        if (navigation.some(item => item.dataset.page === "candidaturas" && item.classList.contains("active"))) renderizarCandidaturas();
    }
    if (event.key === "vexa_mensagens" || event.key === notificationStorageKey) {
        syncEmpresaNotificationsFromStorage();
        atualizarIndicadorNotificacoesEmpresa();
    }
    if (event.key === "vexa_avaliacoes") {
        if (navigation.some(item => item.dataset.page === "candidaturas" && item.classList.contains("active"))) renderizarCandidaturas();
        if (navigation.some(item => item.dataset.page === "perfil" && item.classList.contains("active"))) renderizarPerfil();
    }
});

window.addEventListener("vexa:ratings-updated", () => {
    if (navigation.some(item => item.dataset.page === "candidaturas" && item.classList.contains("active"))) renderizarCandidaturas();
    if (navigation.some(item => item.dataset.page === "perfil" && item.classList.contains("active"))) renderizarPerfil();
});

function atualizarIndicadorNotificacoesEmpresa() {
    const button = document.getElementById("notification-button");
    if (!button) return;
    const unread = getNotificationsEmpresa().filter(item => item.recipient === "empresa" && !item.read).length;
    const dot = document.querySelector(".bell-dot");
    if (dot) dot.hidden = unread === 0;
    const chatDot = chatToggle?.querySelector(".notification-dot");
    if (chatDot) chatDot.hidden = unread === 0;
    button.setAttribute("aria-label", unread ? `Abrir notificações, ${unread} nova(s)` : "Abrir notificações");
}

syncEmpresaNotificationsFromStorage();
atualizarIndicadorNotificacoesEmpresa();

function renderizarNotificacoesEmpresa() {
    const list = document.getElementById("notification-list");
    if (!list) return;
    const notifications = getNotificationsEmpresa().filter(item => item.recipient === "empresa");
    list.innerHTML = notifications.length ? notifications.map(item => {
        const date = new Date(item.timestamp);
        const time = Number.isNaN(date.getTime()) ? "" : date.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        const projectName = item.projectName || projetos.find(project => Number(project.id) === Number(item.projectId))?.nome || "";
        const icon = item.type === "application" ? "file-text" : item.type === "rating-received" ? "star" : "message-circle";
        const projectLine = projectName ? `<span class="notification-project">${protegerTexto(projectName)}</span>` : "";
        const label = `${item.read ? "Lida" : "N\u00e3o lida"}: ${item.sender}${projectName ? `, ${projectName}` : ""}`;
        return `<button type="button" class="notification-item ${item.read ? "read" : "unread"}" data-notification-id="${protegerTexto(item.id)}" aria-label="${protegerTexto(label)}"><i data-lucide="${icon}"></i><span class="notification-copy"><strong>${protegerTexto(item.sender)}</strong>${projectLine}<span class="notification-preview">${protegerTexto(item.preview)}</span><small>${protegerTexto(time)}</small></span>${item.read ? "" : '<span class="notification-unread-mark" aria-hidden="true"></span>'}</button>`;
    }).join("") : `<p class="notification-empty">Nenhuma notifica\u00e7\u00e3o no momento.</p>`;
    if (window.lucide) window.lucide.createIcons();
}
notificationButton?.addEventListener("click", () => {
    syncEmpresaNotificationsFromStorage();
    renderizarNotificacoesEmpresa();
    atualizarIndicadorNotificacoesEmpresa();
});

document.getElementById("notification-panel")?.addEventListener("click", event => {
    const item = event.target.closest("[data-notification-id]");
    if (!item) return;
    const notifications = getNotificationsEmpresa();
    const notification = notifications.find(value => value.id === item.dataset.notificationId);
    if (!notification) return;

    notification.read = true;
    saveNotificationsEmpresa(notifications);
    notificationPanel.hidden = true;
    notificationButton?.setAttribute("aria-expanded", "false");

    if (notification.type === "application") {
        navegar("projetos");
        abrirProjeto(Number(notification.projectId));
        const applicationCard = document.getElementById(`application-${Number(notification.projectId)}-${Number(notification.freelancerId)}`);
        applicationCard?.classList.add("notification-target");
        applicationCard?.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (notification.type === "rating-received") {
        navegar("perfil");
        requestAnimationFrame(() => document.getElementById(`rating-review-${notification.ratingId}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    } else {
        const match = String(notification.conversationKey || "").match(/^freelancer:(\d+)(?::project:([^:]+):application:(.+))?/);
        if (match) abrirConversa(Number(match[1]), match[2] || null, match[3] || null);
    }

    atualizarIndicadorNotificacoesEmpresa();
    renderizarNotificacoesEmpresa();
});
