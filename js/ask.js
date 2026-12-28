/* ==================== INTERACTIVE "ASK ME ?" CHATBOT ==================== */
// Optional: point this to your own serverless endpoint (e.g. Cloudflare Worker /
// Vercel Function wrapping an LLM API) to enable live LLM responses without
// exposing any API key in frontend code. Expects POST { message, history } -> { reply }.
const ASK_API_ENDPOINT = "";

const DEFAULT_ASK_CHIPS = [
    { label: "Current builds?", prompt: "What are you currently building?" },
    { label: "Tech stack?", prompt: "What is your tech stack?" },
    { label: "Open for roles?", prompt: "Are you open for internships?" },
    { label: "Grocerease?", prompt: "Tell me about Grocerease" },
];

const INITIAL_ASK_GREETING =
    'Hey — ask me anything about my projects, stack, hackathons, background, or links. You can also ask follow-ups like "does it have a live link?" or "what else?".';

const chatState = {
    history: [],
    lastIntent: null,
    lastProject: null,
    lastCategory: null,
    usedVariants: new Map(),
    shownProjects: new Set(),
    isReplying: false,
};

const ASK_STOP_WORDS = new Set([
    "a", "an", "the", "is", "are", "was", "were", "am", "be", "been", "being",
    "do", "does", "did", "can", "could", "would", "should", "will", "shall",
    "may", "might", "i", "me", "my", "mine", "you", "your", "yours", "we",
    "us", "our", "he", "she", "it", "its", "they", "them", "their", "this",
    "that", "these", "those", "of", "to", "for", "in", "on", "at", "by",
    "from", "with", "about", "as", "into", "like", "just", "please", "tell",
    "give", "show", "know", "some", "any", "much", "really", "very", "also",
    "so", "if", "or", "and", "but", "not", "no", "yes", "up", "out",
    "who", "what", "when", "where", "why", "how", "which",
]);

/* Alias tokens for fuzzy per-project matching */
const PROJECT_ALIASES = {
    "01": ["grocerease", "grocery", "groceries", "meal", "meal planning", "inventory", "shopping list"],
    "02": ["insparx", "innovation", "discovery platform"],
    "03": ["ai health analyzer", "health analyzer", "health diagnostics", "diagnostics"],
    "04": ["pitch mirror", "pitch coach", "presentation analyzer", "public speaking"],
    "05": ["stresssense", "stress sense", "stress detection", "wellbeing"],
    "06": ["voice agent", "voice ai", "conversational voice", "low latency"],
    "07": ["visiting card agent", "visiting card", "business card", "card parser", "contact extraction"],
    "08": ["campus cred", "campuscred", "student payments", "perks", "rewards platform"],
    "09": ["autoshield", "auto shield", "protection", "real-time alerts"],
    "10": ["open 3d", "open3d", "robotics", "data annotation", "3d data", "perception"],
    "11": ["banarassutr", "banaras sutr", "banaras", "sutr", "ecommerce", "e-commerce", "brand website"],
};

/* Detailed verified notes on each stack tool */
const TOOL_DETAILS = {
    python: {
        keywords: ["python", "py"],
        replies: [
            "Python is my core language for AI / ML pipelines, agentic workflows, computer vision tasks, and data tooling like XGBoost.",
            "I reach for Python most when building ML models, parsing/automation agents, and backend experiments around projects like Voice Agent and Visiting Card Agent.",
        ],
    },
    xgboost: {
        keywords: ["xgboost", "gradient boosting", "boosting"],
        replies: [
            "I use XGBoost for structured ML modeling and analytics work where fast, reliable tabular predictions matter.",
            "XGBoost sits on the AI & Languages side of my stack alongside Python—useful whenever a problem calls for sharp classical ML rather than an LLM.",
        ],
    },
    nextjs: {
        keywords: ["next.js", "nextjs", "next js", "react"],
        replies: [
            "Next.js is my go-to for fast, responsive front-end and full-stack web products—pairing clean UI with scalable routing and APIs.",
            "On the web side, I build with Next.js alongside Node.js and MongoDB to move quickly from idea to a polished full-stack interface.",
        ],
    },
    nodejs: {
        keywords: ["node.js", "nodejs", "node js", "node"],
        replies: [
            "I use Node.js for backend services and API layers that connect full-stack web interfaces with databases like MongoDB.",
            "Node.js rounds out my Web & Data stack (Next.js, Node.js, MongoDB) for building end-to-end product flows.",
        ],
    },
    mongodb: {
        keywords: ["mongodb", "mongo", "database", "db", "nosql"],
        replies: [
            "MongoDB is my listed database for full-stack apps—handy when iterating rapidly on flexible document schemas during product builds and hackathons.",
            "For data persistence across web projects, I work with MongoDB alongside Node.js and Next.js.",
        ],
    },
    ns3: {
        keywords: ["ns-3", "ns3", "network simulation", "simulation", "networking", "routing", "network"],
        replies: [
            "I work with NS-3 for network simulations alongside my JNCIA-Junos certification. Understanding the infrastructure layer makes me sharper as a full-stack and AI engineer.",
            "My networking foundation combines hands-on NS-3 simulations with Juniper's JNCIA-Junos certification covering core routing and networking concepts.",
        ],
    },
    git: {
        keywords: ["git", "version control"],
        replies: [
            "Git handles version control across all my builds, experiments, and team hackathon sprints.",
            "I use Git day-to-day for collaborative branching and shipping clean iterations across projects.",
        ],
    },
};

/* ==================== VARIATION & STATE HELPERS ==================== */
function normalizeText(raw) {
    return String(raw || "")
        .toLowerCase()
        .replace(/[’']/g, "'")
        .replace(/[^a-z0-9+.\-\/\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function tokenize(normalized) {
    return normalized
        .split(" ")
        .map((t) => t.replace(/^[.\-\/]+|[.\-\/]+$/g, ""))
        .filter((t) => t.length > 0 && !ASK_STOP_WORDS.has(t));
}

function buildPhraseRegex(phrase) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const startsWord = /^[a-z0-9]/i.test(phrase);
    const endsWord = /[a-z0-9]$/i.test(phrase);
    return new RegExp(`${startsWord ? "\\b" : ""}${escaped}${endsWord ? "\\b" : ""}`, "i");
}

function hasAnyPhrase(q, phrases) {
    return phrases.some((phrase) => buildPhraseRegex(phrase).test(q));
}

function countPhraseHits(q, phrases) {
    return phrases.reduce((sum, phrase) => {
        if (!buildPhraseRegex(phrase).test(q)) return sum;
        return sum + (phrase.includes(" ") ? 2 : 1);
    }, 0);
}

function pickVariant(key, options) {
    if (!options || !options.length) return "";
    if (options.length === 1) return options[0];

    let used = chatState.usedVariants.get(key);
    if (!used) {
        used = new Set();
        chatState.usedVariants.set(key, used);
    }

    if (used.size >= options.length) {
        const lastIdx = Array.from(used).pop();
        used.clear();
        if (lastIdx !== undefined) used.add(lastIdx);
    }

    for (let i = 0; i < options.length; i++) {
        if (!used.has(i)) {
            used.add(i);
            return options[i];
        }
    }
    return options[0];
}

function formatProjectList(list, limit = 5) {
    const names = list.slice(0, limit).map((p) => p.title);
    if (list.length > limit) {
        return `${names.join(", ")}, and ${list.length - limit} more`;
    }
    if (names.length <= 1) return names[0] || "";
    if (names.length === 2) return `${names[0]} and ${names[1]}`;
    return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function describeProject(project, detailed = false) {
    const cats = project.categories.join(" · ");
    const hasLive = Boolean(project.liveUrl && project.liveUrl.trim());
    const hasGithub = Boolean(project.githubUrl && project.githubUrl.trim());
    const linkNote = hasLive
        ? `Live demo: ${project.liveUrl}`
        : "The live URL isn't published yet (marked as coming soon on its card).";
    const repoNote = hasGithub
        ? `GitHub: ${project.githubUrl}`
        : "GitHub link is coming soon.";

    if (detailed) {
        return pickVariant(`proj_detail_${project.num}`, [
            `${project.title} is build #${project.num}${project.featured ? " (my featured build)" : ""} under ${cats}. ${project.description} ${repoNote} · ${linkNote}`,
            `Here's a closer look at ${project.title} (${cats}): ${project.description} You can open its card in My Work to inspect disciplines or jump to the links — ${linkNote}`,
        ]);
    }

    return pickVariant(`proj_${project.num}`, [
        `${project.title} (${cats}) — ${project.description} Ask if you want its GitHub/live link or another build!`,
        `#${project.num} ${project.title} sits in ${cats}. ${project.description}`,
        `${project.title} focuses on ${cats}: ${project.description}`,
    ]);
}

function findMatchingProjects(q) {
    const matches = [];
    projects.forEach((project) => {
        const cleanTitle = project.title.toLowerCase().replace(/\s*\(.*\)/, "").trim();
        const aliases = PROJECT_ALIASES[project.num] || [];
        let score = 0;

        if (q.includes(project.title.toLowerCase())) score += 10;
        else if (cleanTitle.length >= 3 && q.includes(cleanTitle)) score += 8;

        aliases.forEach((alias) => {
            if (hasAnyPhrase(q, [alias])) {
                score += alias.includes(" ") ? 5 : 4;
            }
        });

        if (score > 0) matches.push({ project, score });
    });

    return matches
        .sort((a, b) => b.score - a.score)
        .map((entry) => entry.project);
}

function getNextUnshownProject(category = null) {
    const pool = category
        ? projects.filter((p) => p.categories.includes(category))
        : projects;
    if (!pool.length) return null;

    let next = pool.find((p) => !chatState.shownProjects.has(p.num));
    if (!next) {
        // Cycle cleanly once every project in the pool has been shared
        pool.forEach((p) => chatState.shownProjects.delete(p.num));
        next = pool[0];
    }
    return next;
}

function buildLinkResponse(project) {
    if (!project) {
        return pickVariant("links_general", [
            "Every project card in My Work now has dedicated GitHub and Live buttons. Right now, GitHub links point to https://github.com/karthikpatnam and live URLs are queued to be added soon.",
            "My GitHub profile is https://github.com/karthikpatnam, and each project card's bottom bar (plus its Quick-View modal) has slots for its repo and live URL.",
        ]);
    }

    const hasGithub = Boolean(project.githubUrl && project.githubUrl.trim());
    const hasLive = Boolean(project.liveUrl && project.liveUrl.trim());
    const ghText = hasGithub ? project.githubUrl : "not linked yet";
    const liveText = hasLive ? project.liveUrl : "not added yet (shows 'coming soon' on the card)";

    return pickVariant(`links_${project.num}`, [
        `For ${project.title} — GitHub: ${ghText} | Live URL: ${liveText}. You can also click its card in My Work for quick access.`,
        `Links for ${project.title}: GitHub points to ${ghText}, and the live demo URL is ${liveText}.`,
    ]);
}

function buildCategoryResponse(category, intentKey) {
    const list = projects.filter((p) => p.categories.includes(category));
    chatState.lastCategory = category;
    chatState.lastIntent = intentKey;

    if (list.length === 1) {
        const only = list[0];
        chatState.lastProject = only;
        chatState.shownProjects.add(only.num);
        return `In ${category}, I currently have 1 shipped build: ${only.title} — ${only.description}`;
    }

    return pickVariant(`cat_${intentKey}`, [
        `I have ${list.length} builds tagged ${category}: ${formatProjectList(list, 6)}. Want me to break down a specific one?`,
        `${category} shows up across ${list.length} of my ${projects.length} projects — including ${formatProjectList(list, 5)}. Pick any title and I'll share the summary and links.`,
    ]);
}

/* ==================== CONTEXT-AWARE FOLLOW-UP CHIPS ==================== */
function getFollowUpChips() {
    const intent = chatState.lastIntent;
    const proj = chatState.lastProject;

    if (proj && (intent === "project" || intent === "project_links" || intent === "featured_project" || intent === "more")) {
        const shortName = proj.title.replace(/\s*\(.*\)/, "").trim();
        return [
            { label: "Links?", prompt: `What are the links for ${shortName}?` },
            { label: "Another project?", prompt: "Show me another project" },
            { label: "Tech stack?", prompt: "What is your tech stack?" },
            { label: "Open for roles?", prompt: "Are you open for internships?" },
        ];
    }

    if (intent === "stack" || intent === "tool") {
        return [
            { label: "Python?", prompt: "How do you use Python?" },
            { label: "Next.js?", prompt: "Do you use Next.js?" },
            { label: "NS-3?", prompt: "Tell me about NS-3 and networking" },
            { label: "AI projects?", prompt: "Show me your AI / ML projects" },
        ];
    }

    if (intent === "milestones" || intent === "carebridge" || intent === "guidewire" || intent === "bigcode" || intent === "jncia" || intent === "mckinsey") {
        return [
            { label: "How I got here?", prompt: "How did you get here?" },
            { label: "CareBridge AI?", prompt: "Tell me about CareBridge AI" },
            { label: "DEVTrails 2026?", prompt: "Tell me about Guidewire DEVTrails" },
            { label: "Open for roles?", prompt: "Are you open for roles?" },
        ];
    }

    if (intent === "roles" || intent === "contact" || intent === "resume") {
        return [
            { label: "Copy / email?", prompt: "How can I contact you?" },
            { label: "Featured build?", prompt: "What is your featured project?" },
            { label: "Hackathons?", prompt: "What hackathons have you done?" },
            { label: "Tech stack?", prompt: "What is your tech stack?" },
        ];
    }

    return DEFAULT_ASK_CHIPS;
}

function renderPresetChips(chips = DEFAULT_ASK_CHIPS) {
    const container = document.getElementById("askPresetChips");
    if (!container) return;

    container.innerHTML = "";
    chips.forEach((chip) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "px-2.5 py-1.5 border border-dashed border-[var(--border-default)] hover:border-chalk hover:bg-chalk hover:text-void font-mono text-[11px] text-secondary transition-colors cursor-pointer";
        btn.textContent = chip.label;
        btn.addEventListener("click", () => askPreset(chip.prompt));
        container.appendChild(btn);
    });
}

/* ==================== MAIN CONVERSATIONAL ENGINE ==================== */
function getBotReply(query) {
    const raw = String(query || "").trim();
    const q = normalizeText(raw);
    const tokens = tokenize(q);

    if (!q) {
        return "Go ahead and type a question — projects, stack, hackathons, education, or how to reach me.";
    }

    // 1. Check direct comparison between 2 projects
    const matchedProjects = findMatchingProjects(q);
    if (matchedProjects.length >= 2 && hasAnyPhrase(q, ["compare", "vs", "versus", "difference", "differ", "between"])) {
        const [a, b] = matchedProjects;
        chatState.lastProject = a;
        chatState.lastIntent = "compare";
        return `${a.title} (${a.categories.join(" · ")}) focuses on: ${a.description} On the other hand, ${b.title} (${b.categories.join(" · ")}) focuses on: ${b.description}`;
    }

    // 2. Check specific link questions tied to a named project or the last discussed project
    const asksLinks = hasAnyPhrase(q, ["github", "repo", "repository", "source", "source code", "live url", "live link", "live demo", "demo link", "deployed", "deploy", "website link", "url", "link", "links"]);
    if (asksLinks && matchedProjects.length >= 1) {
        chatState.lastProject = matchedProjects[0];
        chatState.lastIntent = "project_links";
        return buildLinkResponse(matchedProjects[0]);
    }
    if (asksLinks && chatState.lastProject && hasAnyPhrase(q, ["it", "its", "this", "that", "one", "project", "build", "live", "demo", "repo", "github", "link", "links", "url"])) {
        // Check if query asks generally about "all projects" or "your github"
        if (!hasAnyPhrase(q, ["your github", "all projects", "profile", "my github"])) {
            chatState.lastIntent = "project_links";
            return buildLinkResponse(chatState.lastProject);
        }
    }

    // 3. Direct named project lookup (e.g. "Tell me about Pitch Mirror")
    if (matchedProjects.length >= 1) {
        const project = matchedProjects[0];
        const isRepeatProject = chatState.lastProject && chatState.lastProject.num === project.num;
        chatState.lastProject = project;
        chatState.lastCategory = project.categories[0] || null;
        chatState.shownProjects.add(project.num);
        chatState.lastIntent = "project";

        const isDetailedAsk = isRepeatProject || hasAnyPhrase(q, ["more", "detail", "details", "explain", "deep", "elaborate", "how"]);
        return describeProject(project, isDetailedAsk);
    }

    // 4. Contextual follow-ups ("tell me more", "another project", "what else?", "why?")
    const asksMore = hasAnyPhrase(q, ["another", "other", "else", "next", "more projects", "different", "random", "something else"]);
    const asksElaborate = hasAnyPhrase(q, ["tell me more", "elaborate", "expand", "explain more", "go deeper", "continue", "more details", "more info"]);

    if (asksMore && (chatState.lastIntent === "project" || chatState.lastIntent === "project_links" || chatState.lastIntent === "featured_project" || chatState.lastIntent === "project_list" || hasAnyPhrase(q, ["project", "projects", "build", "builds", "work"]))) {
        const useCategory = hasAnyPhrase(q, ["same", "similar", "category"]) ? chatState.lastCategory : null;
        const nextProj = getNextUnshownProject(useCategory);
        if (nextProj) {
            chatState.lastProject = nextProj;
            chatState.shownProjects.add(nextProj.num);
            chatState.lastIntent = "project";
            return `Another one to check out is ${describeProject(nextProj, false)}`;
        }
    }

    if (asksElaborate) {
        if (chatState.lastProject) {
            chatState.lastIntent = "project";
            return describeProject(chatState.lastProject, true);
        }
        if (chatState.lastIntent === "story") {
            return "The arc moves across 4 chapters in the About tab: (01) Curiosity & Foundations with NS-3 and JNCIA-Junos, (02) 24-hour Hackathons & Building Fast, (03) Research & Agentic AI, and (04) joining a product-focused engineering or AI team next.";
        }
        if (chatState.lastIntent === "stack") {
            return "Grouped by focus: AI & Languages (Python, XGBoost), Web & Data (Next.js, Node.js, MongoDB), and Systems & Core (NS-3, Git).";
        }
        if (chatState.lastIntent === "milestones") {
            return "Each milestone sharpened a different muscle: DEVTrails 2026 (insurtech + AI), The Big Code 2026 (algorithms), iQOO Hackathon (24-hour shipping), JNCIA-Junos (networking), and McKinsey Forward (structured product thinking).";
        }
    }

    // 5. Check specific tool/tech queries
    for (const [toolKey, tool] of Object.entries(TOOL_DETAILS)) {
        if (hasAnyPhrase(q, tool.keywords)) {
            chatState.lastIntent = "tool";
            return pickVariant(`tool_${toolKey}`, tool.replies);
        }
    }

    // 6. Score general & portfolio intents (allows natural multi-intent blending!)
    const intentDefs = [
        {
            key: "greeting",
            score: countPhraseHits(q, ["hi", "hello", "hey", "yo", "sup", "hola", "namaste", "good morning", "good afternoon", "good evening"]),
            reply: () => {
                chatState.lastIntent = "greeting";
                return pickVariant("greeting", [
                    "Hey! Ask me about any of my 11 builds, my tech stack, hackathons, education, or open roles.",
                    "Hello! I'm Karthik's portfolio assistant. Want to explore projects, Agentic AI work, or how I got here?",
                    "Hi there — happy to help you dig through my projects, stack, milestones, or links. What are you curious about?",
                ]);
            },
        },
        {
            key: "smalltalk_how",
            score: countPhraseHits(q, ["how are you", "how r u", "how's it going", "whats up", "what's up"]),
            reply: () => {
                chatState.lastIntent = "smalltalk_how";
                return pickVariant("smalltalk_how", [
                    "Doing great and focused on shipping clean software. What would you like to know about my work or background?",
                    "All good on this end! Ready to answer questions on my AI builds, hackathons, or stack.",
                ]);
            },
        },
        {
            key: "thanks",
            score: countPhraseHits(q, ["thanks", "thank you", "thx", "appreciate", "awesome", "cool", "nice", "great job", "helpful"]),
            reply: () => {
                chatState.lastIntent = "thanks";
                return pickVariant("thanks", [
                    "Glad that helped! Feel free to ask about another project or reach out anytime via email below.",
                    "Anytime — let me know if you want links, stack details, or the story behind any build.",
                ]);
            },
        },
        {
            key: "farewell",
            score: countPhraseHits(q, ["bye", "goodbye", "see you", "see ya", "cya", "take care"]),
            reply: () => {
                chatState.lastIntent = "farewell";
                return pickVariant("farewell", [
                    `See you around! You can always reach me at ${CONTACT_EMAIL} or connect on LinkedIn/GitHub.`,
                    "Thanks for stopping by. Good luck with what you're building!",
                ]);
            },
        },
        {
            key: "identity",
            score: countPhraseHits(q, ["who are you", "who is karthik", "about you", "about yourself", "introduce", "introduction", "bio", "profile", "your name", "what is your name"]),
            reply: () => {
                chatState.lastIntent = "identity";
                return pickVariant("identity", [
                    "I'm Karthik Patnam — a final-year B.Tech student at SRM University-AP focused on Product Management, Agentic AI, Networking, and Full-Stack development.",
                    "Karthik Patnam here (KP). I turn open-ended questions into working software—spanning Agentic AI workflows, computer vision, full-stack web apps, and networking.",
                ]);
            },
        },
        {
            key: "education",
            score: countPhraseHits(q, ["education", "college", "university", "srm", "srm ap", "srm university", "btech", "b.tech", "degree", "study", "studying", "graduate", "graduation", "final year"]),
            reply: () => {
                chatState.lastIntent = "education";
                return pickVariant("education", [
                    "I'm in my final year of B.Tech at SRM University-AP (Class of 2026), pairing CS fundamentals with systems work like NS-3, JNCIA-Junos prep, and hands-on AI/full-stack builds.",
                    "Final-year B.Tech @ SRM University-AP (2026). That sandbox let me explore networking, machine learning, hackathons, and product engineering together.",
                ]);
            },
        },
        {
            key: "location",
            score: countPhraseHits(q, ["where", "location", "based", "city", "country", "india", "remote"]),
            reply: () => {
                chatState.lastIntent = "location";
                return pickVariant("location", [
                    "I'm currently studying at SRM University-AP in India. For remote vs. onsite role details, feel free to email me directly!",
                    "Based at SRM University-AP (India). Happy to discuss remote, hybrid, or onsite opportunities over email.",
                ]);
            },
        },
        {
            key: "resume",
            score: countPhraseHits(q, ["resume", "cv", "pdf", "download"]),
            reply: () => {
                chatState.lastIntent = "resume";
                return pickVariant("resume", [
                    `Click the Resume button in the top-right navbar to open my PDF resume (Resume_v08.pdf) in a new tab. You can also reach me at ${CONTACT_EMAIL}.`,
                    `My Resume PDF is live right on the Resume button in the navbar—click it to view or download, or ask me about my projects, stack, or milestones here.`,
                ]);
            },
        },
        {
            key: "contact",
            score: countPhraseHits(q, ["email", "mail", "contact", "reach", "connect", "linkedin", "message", "social"]),
            reply: () => {
                chatState.lastIntent = "contact";
                return pickVariant("contact", [
                    `Best way to reach me is ${CONTACT_EMAIL} (there's a Copy Email button in the footer), or connect on LinkedIn and GitHub: https://github.com/karthikpatnam`,
                    `You can email me at ${CONTACT_EMAIL}, browse code at https://github.com/karthikpatnam, or tap LinkedIn in the footer.`,
                ]);
            },
        },
        {
            key: "links_general",
            score: asksLinks ? 3 : 0,
            reply: () => {
                chatState.lastIntent = "project_links";
                return buildLinkResponse(null);
            },
        },
        {
            key: "current_work",
            score: countPhraseHits(q, ["currently", "right now", "building", "working on", "latest", "recent"]),
            reply: () => {
                chatState.lastIntent = "current_work";
                return pickVariant("current_work", [
                    "Right now I'm focused on Agentic AI workflows, sharpening builds like Grocerease and Voice Agent, and pushing forward in hackathons like Guidewire DEVTrails 2026.",
                    "Current focus: practical agentic AI systems, refining Grocerease and Voice Agent, and applying structured problem-solving through DEVTrails 2026 — Soar Phase.",
                ]);
            },
        },
        {
            key: "stack",
            score: countPhraseHits(q, ["stack", "tech stack", "tech", "technology", "technologies", "tools", "skills", "skill", "languages", "language", "framework", "frameworks", "coding", "programming"]),
            reply: () => {
                chatState.lastIntent = "stack";
                return pickVariant("stack", [
                    "My core stack breaks into three groups — AI & Languages: Python, XGBoost · Web & Data: Next.js, Node.js, MongoDB · Systems & Core: NS-3, Git.",
                    "Tools I work with: Python and XGBoost for AI/ML, Next.js + Node.js + MongoDB for full-stack apps, plus NS-3 and Git on the systems side.",
                ]);
            },
        },
        {
            key: "roles",
            score: countPhraseHits(q, ["intern", "internship", "internships", "job", "jobs", "role", "roles", "open", "hire", "hiring", "opportunity", "opportunities", "freelance", "collaborate", "collab", "work together", "available"]),
            reply: () => {
                chatState.lastIntent = "roles";
                return pickVariant("roles", [
                    `Yes — I'm open to Product Management, Agentic AI, and Full-Stack roles or internships (final-year B.Tech @ SRM AP). Reach out at ${CONTACT_EMAIL}!`,
                    `Definitely open! I'm looking for product-focused engineering, AI, or PM teams where I can own end-to-end user problems. Drop a note at ${CONTACT_EMAIL}.`,
                ]);
            },
        },
        {
            key: "featured_project",
            score: countPhraseHits(q, ["featured", "best", "top", "favorite", "favourite", "proud", "flagship", "main project"]),
            reply: () => {
                const feat = projects.find((p) => p.featured) || projects[0];
                chatState.lastProject = feat;
                chatState.lastCategory = feat.categories[0] || null;
                chatState.shownProjects.add(feat.num);
                chatState.lastIntent = "featured_project";
                return `My featured build is ${feat.title} (${feat.categories.join(" · ")}): ${feat.description} Ask for its links or another project!`;
            },
        },
        {
            key: "project_list",
            score: countPhraseHits(q, ["how many projects", "how many", "count", "total", "list", "all projects", "projects", "builds", "portfolio", "work", "shipped", "made", "created"]),
            reply: () => {
                chatState.lastIntent = "project_list";
                const counts = categories
                    .filter((c) => c !== "All")
                    .map((c) => `${c} (${projects.filter((p) => p.categories.includes(c)).length})`)
                    .join(", ");
                return pickVariant("project_list", [
                    `I have ${projects.length} builds in the portfolio spanning ${counts}. Featured first is Grocerease — ask about any category or project name!`,
                    `There are ${projects.length} shipped projects in My Work, including ${formatProjectList(projects, 5)}. Filter by category or ask me about any one of them.`,
                ]);
            },
        },
        {
            key: "category_cv",
            score: countPhraseHits(q, ["computer vision", "cv", "vision", "image", "camera", "detection", "ocr"]),
            reply: () => buildCategoryResponse("Computer Vision", "category_cv"),
        },
        {
            key: "category_ai",
            score: countPhraseHits(q, ["ai", "ml", "ai/ml", "agentic", "agent", "agents", "llm", "machine learning", "data analyst", "analytics", "data"]),
            reply: () => buildCategoryResponse("AI / ML", "category_ai"),
        },
        {
            key: "category_fullstack",
            score: countPhraseHits(q, ["full stack", "fullstack", "full-stack", "backend", "web app", "web dev"]),
            reply: () => buildCategoryResponse("Full Stack", "category_fullstack"),
        },
        {
            key: "category_frontend",
            score: countPhraseHits(q, ["front end", "frontend", "front-end", "ui", "website"]),
            reply: () => buildCategoryResponse("Front End", "category_frontend"),
        },
        {
            key: "category_finance",
            score: countPhraseHits(q, ["finance", "payment", "payments", "fintech"]),
            reply: () => buildCategoryResponse("Finance & Payments", "category_finance"),
        },
        {
            key: "product_focus",
            score: countPhraseHits(q, ["product management", "product manager", "pm", "product", "prioritization", "roadmap", "user problem", "users"]),
            reply: () => {
                chatState.lastIntent = "product_focus";
                return pickVariant("product_focus", [
                    "On the product side, I focus on scoping ruthlessly, turning ambiguous user problems into clean core flows, and pairing technical depth with structured problem-solving (further sharpened through McKinsey Forward).",
                    "Shipping CareBridge AI under 24 hours reinforced how I approach product: cut the fluff, nail the core demo flow, design human-in-the-loop fallbacks, and make the UX unforgettable.",
                ]);
            },
        },
        {
            key: "carebridge",
            score: countPhraseHits(q, ["carebridge", "care bridge", "iqoo", "healthcare"]) * 3,
            reply: () => {
                chatState.lastIntent = "carebridge";
                return "CareBridge AI was built during the iQOO Hackathon — an intelligent healthcare assistance platform shipped under a 24-hour clock. It taught our team ruthless prioritization and crisp demo-flow execution.";
            },
        },
        {
            key: "guidewire",
            score: countPhraseHits(q, ["guidewire", "devtrails", "soar", "insurtech"]) * 3,
            reply: () => {
                chatState.lastIntent = "guidewire";
                return "In Guidewire DEVTrails 2026, I advanced to the Soar Phase — designing scalable insurtech and AI-driven solutions.";
            },
        },
        {
            key: "bigcode",
            score: countPhraseHits(q, ["google", "big code", "the big code", "algorithmic", "dsa"]) * 3,
            reply: () => {
                chatState.lastIntent = "bigcode";
                return "I competed in Google India — The Big Code 2026 (Round 1), tackling algorithmic problem-solving and software engineering challenges.";
            },
        },
        {
            key: "jncia",
            score: countPhraseHits(q, ["jncia", "junos", "juniper", "certification", "certificate", "cert", "certified"]) * 3,
            reply: () => {
                chatState.lastIntent = "jncia";
                return "I hold the JNCIA-Junos certification (Juniper Networks Certified Associate), demonstrating core networking and routing fundamentals alongside my NS-3 simulation work.";
            },
        },
        {
            key: "mckinsey",
            score: countPhraseHits(q, ["mckinsey", "forward", "fellow", "fellowship", "leadership"]) * 3,
            reply: () => {
                chatState.lastIntent = "mckinsey";
                return "I completed the McKinsey Forward Program — building structured problem-solving, digital adaptability, and product leadership skills.";
            },
        },
        {
            key: "milestones",
            score: countPhraseHits(q, ["hackathon", "hackathons", "competition", "award", "awards", "achievement", "achievements", "milestone", "milestones", "accomplishment", "hackwithinfy"]),
            reply: () => {
                chatState.lastIntent = "milestones";
                return pickVariant("milestones", [
                    "Key milestones: HackWithInfy 2026, Google India's The Big Code 2026 (Round 1), Guidewire DEVTrails 2026 (Soar Phase), iQOO Hackathon (CareBridge AI), and the McKinsey.org Forward Program.",
                    "My timeline spans competitive hackathons and programs (HackWithInfy 2026, The Big Code 2026, DEVTrails 2026, iQOO / CareBridge AI, McKinsey.org Forward) plus certifications like JNCIA-Junos, MongoDB University paths, and Google Cloud Gen AI Academy.",
                ]);
            },
        },
        {
            key: "story",
            score: countPhraseHits(q, ["story", "journey", "got here", "how did you get", "path", "origin", "chapter", "chapters", "started", "background", "experience"]),
            reply: () => {
                chatState.lastIntent = "story";
                return pickVariant("story", [
                    "It started with curiosity about how software and networks talk under the hood at SRM AP, deepened through my Hybrid ML-PSO FANETs thesis and certifications (JNCIA-Junos, MongoDB University, Google Cloud Gen AI Academy), and sharpened across national hackathons.",
                    "My Journey — How I got here section covers 4 stages: Foundations, Building & Research, Hackathons & Programs, and Thinking Out Loud (curated LinkedIn notes).",
                ]);
            },
        },
        {
            key: "strengths",
            score: countPhraseHits(q, ["strength", "strengths", "why hire", "why you", "stand out", "unique", "superpower", "good at", "best at"]),
            reply: () => {
                chatState.lastIntent = "strengths";
                return pickVariant("strengths", [
                    "My edge sits at the intersection of systems fundamentals (NS-3, JNCIA-Junos), product framing (McKinsey Forward, rapid scoping), and fast full-stack + Agentic AI execution.",
                    "I think about feedback loops, tool interfaces, and human-in-the-loop fallbacks—not just prompts—and I enjoy owning ambiguous problems end to end.",
                ]);
            },
        },
        {
            key: "philosophy",
            score: countPhraseHits(q, ["philosophy", "approach", "mindset", "process", "principle", "curiosity", "question mark"]),
            reply: () => {
                chatState.lastIntent = "philosophy";
                return pickVariant("philosophy", [
                    "Curiosity first, code second. Every build on this portfolio starts as an open question (?)—define the real user problem clearly, cut fluff, and ship a working loop.",
                    "I treat Agentic AI as systems design: reliable feedback loops, clear tool interfaces, and graceful human-in-the-loop fallbacks instead of chaining brittle prompts.",
                ]);
            },
        },
        {
            key: "personal_boundary",
            score: countPhraseHits(q, ["age", "birthday", "salary", "ctc", "gpa", "cgpa", "phone number", "address", "hobby", "hobbies", "movie", "music", "favorite food", "girlfriend", "weather"]),
            reply: () => {
                chatState.lastIntent = "personal_boundary";
                return pickVariant("personal_boundary", [
                    `That detail isn't on my portfolio—I keep this chat focused on my projects, stack, milestones, and roles. For anything personal or specific, feel free to reach out at ${CONTACT_EMAIL}!`,
                    `I don't have that info in my portfolio notes, so I'd rather not guess. You can ask me about my 11 builds, stack, or hackathons—or email ${CONTACT_EMAIL} directly.`,
                ]);
            },
        },
    ];

    const ranked = intentDefs
        .filter((d) => d.score > 0)
        .sort((a, b) => b.score - a.score);

    if (ranked.length >= 1) {
        const primary = ranked[0];
        // Blend a second distinct strong intent for compound questions (skip greetings/smalltalk blending with unrelated items)
        const nonTrivial = new Set(["greeting", "smalltalk_how", "thanks", "farewell"]);
        const secondary = ranked.find(
            (d) => d.key !== primary.key
                && d.score >= 1
                && !nonTrivial.has(primary.key)
                && !nonTrivial.has(d.key)
                && !(primary.key === "project_list" && d.key.startsWith("category_"))
                && !(primary.key.startsWith("category_") && d.key === "project_list")
        );

        const firstReply = primary.reply();
        if (secondary && q.split(/\b(and|also|plus|\?)\b/i).length >= 2) {
            const secondReply = secondary.reply();
            chatState.lastIntent = primary.key;
            return `${firstReply}\n\nAlso — ${secondReply}`;
        }
        return firstReply;
    }

    // 7. Token overlap fallback against project titles/descriptions (catches partial phrasing!)
    if (tokens.length > 0) {
        const scoredByOverlap = projects.map((p) => {
            const haystack = `${p.title} ${p.description} ${p.categories.join(" ")}`.toLowerCase();
            const hits = tokens.filter((t) => t.length >= 3 && haystack.includes(t)).length;
            return { project: p, hits };
        }).filter((entry) => entry.hits > 0).sort((a, b) => b.hits - a.hits);

        if (scoredByOverlap.length > 0) {
            const top = scoredByOverlap[0].project;
            chatState.lastProject = top;
            chatState.shownProjects.add(top.num);
            chatState.lastIntent = "project";
            return `Closest match in my portfolio: ${top.title} (${top.categories.join(" · ")}) — ${top.description}`;
        }
    }

    // 8. Non-repeating honest fallback reflecting the user's question
    const topicHint = tokens.slice(0, 3).join(" ") || "that";
    chatState.lastIntent = "fallback";
    return pickVariant("fallback", [
        `I don't have a specific note about "${topicHint}" in this portfolio yet. Try asking about my 11 builds (like Grocerease, Voice Agent, or Pitch Mirror), my stack, hackathons, or open roles!`,
        `Hmm, I couldn't find anything tied to "${topicHint}" here—I only answer from what's actually on this site. Want to explore AI / ML projects, JNCIA-Junos, or how to get in touch?`,
        `Good catch—"${topicHint}" isn't covered in my portfolio notes. I'd be happy to walk you through a project, my tools (Python, Next.js, NS-3, XGBoost), or reach out directly at ${CONTACT_EMAIL}.`,
        `I'm not sure about "${topicHint}" from the info here alone. Ask me something like "What computer vision projects have you built?" or "Tell me about CareBridge AI"!`,
    ]);
}

// Keep alias for any external caller
function getMockReply(query) {
    return getBotReply(query);
}

/* ==================== OPTIONAL SERVERLESS LLM BRIDGE ==================== */
async function fetchReply(query) {
    if (ASK_API_ENDPOINT) {
        try {
            const res = await fetch(ASK_API_ENDPOINT, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: query,
                    history: chatState.history.slice(-10),
                }),
            });
            if (res.ok) {
                const data = await res.json();
                if (data && typeof data.reply === "string" && data.reply.trim()) {
                    return data.reply.trim();
                }
            }
        } catch {
            // Fall through smoothly to the local portfolio engine
        }
    }
    return getBotReply(query);
}

/* ==================== MODAL & DOM RENDERING ==================== */
function openAskModal() {
    appState.lastFocusedElement = document.activeElement;
    const modal = document.getElementById("askModal");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    renderPresetChips(chatState.history.length ? getFollowUpChips() : DEFAULT_ASK_CHIPS);
    setTimeout(() => {
        const input = document.getElementById("chatInput");
        if (input) input.focus();
    }, 60);
}

function openAskWithPrompt(question) {
    openAskModal();
    setTimeout(() => submitChatQuery(question), 180);
}

function closeAskModal() {
    const modal = document.getElementById("askModal");
    if (!modal || !modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!document.getElementById("projectModal").classList.contains("is-open")) {
        document.body.style.overflow = "";
    }
    if (appState.lastFocusedElement && typeof appState.lastFocusedElement.focus === "function") {
        appState.lastFocusedElement.focus();
    }
}

function resetAskChat() {
    chatState.history = [];
    chatState.lastIntent = null;
    chatState.lastProject = null;
    chatState.lastCategory = null;
    chatState.usedVariants.clear();
    chatState.shownProjects.clear();
    chatState.isReplying = false;

    const container = document.getElementById("chatMessages");
    if (container) {
        container.innerHTML = "";
        appendMessage(INITIAL_ASK_GREETING, false);
    }
    renderPresetChips(DEFAULT_ASK_CHIPS);
    const input = document.getElementById("chatInput");
    if (input) input.focus();
}

function appendMessage(text, isUser = false) {
    const container = document.getElementById("chatMessages");
    if (!container) return;

    const wrapper = document.createElement("div");
    wrapper.className = isUser ? "flex items-start justify-end gap-3" : "flex items-start gap-3";

    if (isUser) {
        const bubble = document.createElement("div");
        bubble.className = "border border-chalk bg-chalk text-void px-4 py-2.5 text-xs sm:text-sm max-w-[85%] font-medium leading-relaxed break-words";
        bubble.textContent = text;
        wrapper.appendChild(bubble);
    } else {
        const badge = document.createElement("span");
        badge.className = "w-6 h-6 border border-chalk text-chalk flex items-center justify-center font-mono text-xs shrink-0 mt-0.5";
        badge.textContent = "?";

        const bubble = document.createElement("div");
        bubble.className = "border border-[var(--border-default)] bg-surface px-4 py-3 text-secondary leading-relaxed max-w-[88%] break-words whitespace-pre-line";
        bubble.textContent = text;

        wrapper.appendChild(badge);
        wrapper.appendChild(bubble);
    }

    container.appendChild(wrapper);
    container.scrollTop = container.scrollHeight;
}

function showTypingIndicator() {
    const container = document.getElementById("chatMessages");
    if (!container) return null;

    const wrapper = document.createElement("div");
    wrapper.className = "flex items-start gap-3";
    wrapper.innerHTML = `
        <span class="w-6 h-6 border border-chalk text-chalk flex items-center justify-center font-mono text-xs shrink-0 mt-0.5">?</span>
        <div class="border border-[var(--border-subtle)] bg-surface px-4 py-3.5 inline-flex items-center gap-1.5" aria-label="Thinking">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
        </div>
    `;
    container.appendChild(wrapper);
    container.scrollTop = container.scrollHeight;
    return wrapper;
}

function submitChatQuery(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return;

    appendMessage(trimmed, true);
    chatState.history.push({ role: "user", text: trimmed });
    const typingEl = showTypingIndicator();

    const delayPromise = new Promise((resolve) => setTimeout(resolve, 280));
    Promise.all([fetchReply(trimmed), delayPromise]).then(([reply]) => {
        if (typingEl && typingEl.parentNode) typingEl.remove();
        appendMessage(reply, false);
        chatState.history.push({ role: "assistant", text: reply });
        renderPresetChips(getFollowUpChips());
    });
}

function askPreset(q) {
    submitChatQuery(q);
}

function handleChatSubmit(e) {
    e.preventDefault();
    const input = document.getElementById("chatInput");
    if (!input) return;
    const val = input.value.trim();
    if (!val) return;
    input.value = "";
    submitChatQuery(val);
}

window.addEventListener("DOMContentLoaded", () => {
    renderPresetChips(DEFAULT_ASK_CHIPS);
});
