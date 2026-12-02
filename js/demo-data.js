/* Idempotent shared demonstration records for the TechNova project lifecycle. */
(() => {
    const read = (key, fallback) => {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value ?? fallback;
        } catch {
            return fallback;
        }
    };

    const projects = [
        { id: 1, nome: "Identidade visual", categoria: "Design & Branding", descricao: "Desenvolvimento de uma identidade visual moderna para nossa empresa.", orcamento: 3500, budget: 3500, prazo: "3 semanas", deadline: "3 semanas", requisitos: ["Apresentação de conceito", "Aplicações digitais"], requirements: ["Figma ou Illustrator"], habilidades: ["Branding", "Design"], entregaveis: ["Sistema visual e arquivos finais"], deliverables: "Sistema visual e arquivos finais.", empresaId: "technova", publicadoEm: "2026-11-26T09:00:00.000Z", status: "Aberto para candidaturas", recebendoCandidaturas: true, responsavelId: null, responsavelCandidaturaId: null, propostas: 0, icone: "diamond" },
        { id: 2, nome: "Website institucional", categoria: "Desenvolvimento", descricao: "Criação de um website institucional moderno e responsivo.", orcamento: 6000, budget: 6000, prazo: "5 semanas", deadline: "5 semanas", requisitos: ["Website responsivo", "Conteúdo institucional"], requirements: ["HTML, CSS, JavaScript"], habilidades: ["HTML", "CSS", "JavaScript"], entregaveis: ["Website publicado"], deliverables: "Website publicado e documentação.", empresaId: "technova", publicadoEm: "2026-11-25T09:00:00.000Z", status: "Aberto para candidaturas", recebendoCandidaturas: true, responsavelId: null, responsavelCandidaturaId: null, propostas: 0, icone: "code-2" },
        { id: 3, nome: "Estratégia de conteúdo", categoria: "Marketing digital", descricao: "Planejamento estratégico de conteúdo para redes sociais.", orcamento: 3200, budget: 3200, prazo: "4 semanas", deadline: "4 semanas", requisitos: ["Calendário editorial", "Plano de mensuração"], requirements: ["Conteúdo e redes sociais"], habilidades: ["Marketing digital", "Conteúdo"], entregaveis: ["Plano editorial"], deliverables: "Plano editorial e indicadores de acompanhamento.", empresaId: "technova", publicadoEm: "2026-11-24T09:00:00.000Z", status: "Em seleção", recebendoCandidaturas: false, responsavelId: null, responsavelCandidaturaId: null, propostas: 0, icone: "chart-no-axes-column" },
        { id: 101, nome: "Landing page para plataforma financeira", categoria: "Desenvolvimento web", descricao: "Construção de uma landing page responsiva para apresentar uma nova plataforma financeira, com foco em clareza, conversão e acessibilidade.", orcamento: 4800, budget: 4800, prazo: "4 semanas", deadline: "4 semanas", requisitos: ["Experiência com interfaces responsivas", "Boas práticas de acessibilidade", "Integração com formulário de contato"], requirements: ["HTML, CSS e JavaScript", "Design responsivo e acessibilidade"], habilidades: ["HTML", "CSS", "JavaScript", "Acessibilidade"], entregaveis: ["Landing page publicada", "Código-fonte organizado", "Documentação de entrega"], deliverables: "Landing page publicada, código-fonte organizado e documentação de entrega.", empresaId: "technova", publicadoEm: "2026-12-02T09:00:00.000Z", status: "Aberto para candidaturas", recebendoCandidaturas: true, responsavelId: null, responsavelCandidaturaId: null, propostas: 0, icone: "code-2", modo: "Remoto", tipo: "Projeto pontual" },
        { id: 102, nome: "Redesign da experiência do painel web", categoria: "Design de produto", descricao: "Pesquisa e redesign das principais jornadas do painel web da TechNova, priorizando consistência, compreensão dos dados e uso em dispositivos móveis.", orcamento: 6200, budget: 6200, prazo: "5 semanas", deadline: "5 semanas", requisitos: ["Mapeamento das jornadas atuais", "Protótipo navegável", "Validação com usuários"], requirements: ["Figma", "UX Research", "Design System"], habilidades: ["Figma", "UI Design", "UX Research", "Design System"], entregaveis: ["Fluxos priorizados", "Protótipo de alta fidelidade", "Especificações para desenvolvimento"], deliverables: "Fluxos priorizados, protótipo de alta fidelidade e especificações para desenvolvimento.", empresaId: "technova", publicadoEm: "2026-12-02T09:05:00.000Z", status: "Aberto para candidaturas", recebendoCandidaturas: true, responsavelId: null, responsavelCandidaturaId: null, propostas: 0, icone: "panels-top-left", modo: "Remoto", tipo: "Projeto pontual" },
        { id: 103, nome: "Automação do fluxo de relatórios internos", categoria: "Sistemas e automação", descricao: "Implementação de um fluxo que consolida dados operacionais e gera relatórios internos com validação, rastreabilidade e tratamento de erros.", orcamento: 7900, budget: 7900, prazo: "6 semanas", deadline: "6 semanas", requisitos: ["Integração com APIs existentes", "Registro de execuções", "Guia de operação"], requirements: ["JavaScript ou Python", "APIs REST", "Automação de processos"], habilidades: ["JavaScript", "Python", "APIs REST", "Automação"], entregaveis: ["Fluxo automatizado", "Relatórios de validação", "Documentação técnica"], deliverables: "Fluxo automatizado, relatórios de validação e documentação técnica.", empresaId: "technova", publicadoEm: "2026-12-02T09:10:00.000Z", status: "Aberto para candidaturas", recebendoCandidaturas: true, responsavelId: null, responsavelCandidaturaId: null, propostas: 0, icone: "workflow", modo: "Remoto", tipo: "Projeto pontual" },
        { id: 104, nome: "Plano de conteúdo para lançamento de produto", categoria: "Marketing digital", descricao: "Planejamento de conteúdo para o lançamento de um produto B2B, com calendário editorial, peças para redes sociais e acompanhamento de indicadores.", orcamento: 3900, budget: 3900, prazo: "4 semanas", deadline: "4 semanas", requisitos: ["Calendário editorial", "Textos e peças para canais digitais", "Métricas de acompanhamento"], requirements: ["Marketing de conteúdo", "Copywriting", "Planejamento editorial"], habilidades: ["Marketing digital", "Copywriting", "Conteúdo", "Analytics"], entregaveis: ["Calendário editorial", "Pacote inicial de conteúdo", "Relatório de métricas"], deliverables: "Calendário editorial, pacote inicial de conteúdo e relatório de métricas.", empresaId: "technova", publicadoEm: "2026-12-02T09:15:00.000Z", status: "Aberto para candidaturas", recebendoCandidaturas: true, responsavelId: null, responsavelCandidaturaId: null, propostas: 0, icone: "megaphone", modo: "Remoto", tipo: "Projeto pontual" },
        { id: 105, nome: "Sistema visual para linha de produtos digitais", categoria: "Identidade visual", descricao: "Criação de um sistema visual escalável para uma linha de produtos digitais, alinhando marca, componentes gráficos e diretrizes de aplicação.", orcamento: 5400, budget: 5400, prazo: "5 semanas", deadline: "5 semanas", requisitos: ["Conceito visual", "Aplicações em canais digitais", "Guia de uso da identidade"], requirements: ["Branding", "Figma ou Illustrator", "Sistemas visuais"], habilidades: ["Branding", "Figma", "Illustrator", "Design System"], entregaveis: ["Logotipo e elementos gráficos", "Aplicações digitais", "Guia de identidade"], deliverables: "Logotipo e elementos gráficos, aplicações digitais e guia de identidade.", empresaId: "technova", publicadoEm: "2026-12-02T09:20:00.000Z", status: "Aberto para candidaturas", recebendoCandidaturas: true, responsavelId: null, responsavelCandidaturaId: null, propostas: 0, icone: "shapes", modo: "Remoto", tipo: "Projeto pontual" }
    ];

    const storedProjects = read("vexa_projetos", []);
    const storedApplications = read("vexa_candidaturas", []);
    if (!Array.isArray(storedProjects) || !Array.isArray(storedApplications)) return;

    for (const project of projects) {
        if (!storedProjects.some(item => Number(item.id) === project.id)) storedProjects.push(project);
        const currentProject = storedProjects.find(item => Number(item.id) === project.id);
        const alreadyActive = storedApplications.some(item =>
            Number(item.projectId) === project.id
            && Number(item.freelancerId) === 1
            && ["pending", "reviewing", "accepted"].includes(item.statusClass || "pending")
        );
        if (alreadyActive) continue;

        const baseId = project.id === 1 ? "proposta-1-1" : "demo-technova-" + project.id + "-freelancer-1";
        if (storedApplications.some(item => item.applicationId === baseId)) continue;
        let applicationId = baseId;
        let suffix = 2;
        while (storedApplications.some(item => item.applicationId === applicationId)) {
            applicationId = baseId + "-" + suffix++;
        }
        const date = new Date().toLocaleDateString("pt-BR");
        storedApplications.push({
            applicationId,
            projectId: project.id,
            freelancerId: 1,
            company: "TechNova",
            companyId: "technova",
            projectName: currentProject.nome,
            title: currentProject.nome,
            date,
            createdAt: new Date().toISOString(),
            status: "Pendente",
            statusClass: "pending",
            message: "Olá, sou Mariana Costa, designer de produto com experiência em " + currentProject.categoria.toLowerCase() + ". Posso contribuir com as entregas deste projeto usando pesquisa, prototipação e atenção à consistência visual. Meu portfólio reúne trabalhos relacionados a essa área."
        });
    }

    for (const project of storedProjects.filter(item => projects.some(seed => seed.id === Number(item.id)))) {
        project.empresaId ||= "technova";
        project.propostas = storedApplications.filter(item => Number(item.projectId) === Number(project.id)).length;
    }

    localStorage.setItem("vexa_projetos", JSON.stringify(storedProjects));
    localStorage.setItem("vexa_candidaturas", JSON.stringify(storedApplications));
})();
