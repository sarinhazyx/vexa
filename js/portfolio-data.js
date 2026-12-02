(function (root) {
    const emptyPortfolio = {
        nome: "",
        profissao: "",
        localizacao: "",
        headline: "",
        skills: [],
        sobre: "",
        experiencias: [],
        projetosExternos: [],
        formacao: [],
        cursos: []
    };

    const portfolioDefaults = {
        1: {
            nome: "Mariana Costa",
            profissao: "UI/UX Designer",
            localizacao: "S\u00e3o Paulo, SP",
            headline: "Designer focada em criar experi\u00eancias digitais simples e acess\u00edveis.",
            skills: ["Figma", "UX Research", "Design System"],
            sobre: "Designer focada em criar experi\u00eancias digitais simples, acess\u00edveis e alinhadas aos objetivos do neg\u00f3cio.",
            experiencias: [],
            projetosExternos: [],
            formacao: [],
            cursos: []
        }
    };

    root.vexaDefaultPortfolio = function (freelancerId) {
        const base = portfolioDefaults[Number(freelancerId)] || emptyPortfolio;
        return JSON.parse(JSON.stringify(base));
    };

    root.vexaLoadPortfolio = function (freelancerId) {
        const base = root.vexaDefaultPortfolio(freelancerId);
        try {
            const stored = JSON.parse(localStorage.getItem(`vexa_portfolio_freelancer_${Number(freelancerId)}`) || "null");
            return { ...base, ...(stored && typeof stored === "object" ? stored : {}) };
        } catch {
            return base;
        }
    };
})(window);
