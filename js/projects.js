/* ==================== PROJECTS FILTER, SLIDER & QUICK-VIEW MODAL ==================== */
// Inline GitHub mark (Lucide v1 removed brand icons)
const PROJECT_GITHUB_SVG = `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2A10 10 0 0 0 2 12C2 16.42 4.87 20.17 8.84 21.5C9.34 21.58 9.5 21.27 9.5 21C9.5 20.77 9.5 20.14 9.5 19.31C6.73 19.91 6.14 17.97 6.14 17.97C5.68 16.81 5.03 16.5 5.03 16.5C4.12 15.88 5.1 15.9 5.1 15.9C6.1 15.97 6.63 16.93 6.63 16.93C7.5 18.45 8.97 18 9.54 17.76C9.63 17.11 9.89 16.67 10.17 16.42C7.95 16.17 5.62 15.31 5.62 11.5C5.62 10.39 6 9.5 6.65 8.79C6.55 8.54 6.2 7.5 6.75 6.15C6.75 6.15 7.59 5.88 9.5 7.17C10.29 6.95 11.15 6.84 12 6.84C12.85 6.84 13.71 6.95 14.5 7.17C16.41 5.88 17.25 6.15 17.25 6.15C17.8 7.5 17.45 8.54 17.35 8.79C18 9.5 18.38 10.39 18.38 11.5C18.38 15.32 16.04 16.16 13.81 16.41C14.17 16.72 14.5 17.33 14.5 18.26C14.5 19.6 14.5 20.68 14.5 21C14.5 21.27 14.66 21.59 15.17 21.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z"/></svg>`;

function handleMissingProjectUrl(event, kind, projectIndex) {
    event.preventDefault();
    event.stopPropagation();
    const project = projects[projectIndex];
    const title = project ? project.title : "This project";
    const label = kind === "github" ? "GitHub link" : "Live URL";
    showToast(`${label} for ${title} coming soon.`);
}

function buildProjectActionMarkup(project, realIdx, variant = "card") {
    const hasGithub = Boolean(project.githubUrl && project.githubUrl.trim());
    const hasLive = Boolean(project.liveUrl && project.liveUrl.trim());

    if (variant === "modal") {
        const baseCls = "group/link h-10 px-4 border font-mono text-xs uppercase tracking-[0.1em] transition-colors inline-flex items-center justify-between gap-2 cursor-pointer";
        const githubEl = hasGithub
            ? `<a href="${project.githubUrl}" target="_blank" rel="noopener noreferrer"
                    class="${baseCls} border-[var(--border-default)] hover:border-chalk bg-surface hover:bg-chalk text-chalk hover:text-void">
                    <span class="inline-flex items-center gap-2">${PROJECT_GITHUB_SVG}<span>GitHub</span></span>
                    <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"></i>
               </a>`
            : `<button type="button" onclick="handleMissingProjectUrl(event, 'github', ${realIdx})"
                    class="${baseCls} border-dashed border-[var(--border-default)] hover:border-chalk bg-void text-muted hover:text-chalk">
                    <span class="inline-flex items-center gap-2">${PROJECT_GITHUB_SVG}<span>GitHub</span></span>
                    <span class="text-[10px]">Soon</span>
               </button>`;

        const liveEl = hasLive
            ? `<a href="${project.liveUrl}" target="_blank" rel="noopener noreferrer"
                    class="${baseCls} border-chalk bg-chalk text-void hover:bg-void hover:text-chalk font-semibold">
                    <span class="inline-flex items-center gap-2"><i data-lucide="globe" class="w-3.5 h-3.5"></i><span>Live URL</span></span>
                    <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"></i>
               </a>`
            : `<button type="button" onclick="handleMissingProjectUrl(event, 'live', ${realIdx})"
                    class="${baseCls} border-dashed border-[var(--border-default)] hover:border-chalk bg-void text-secondary hover:text-chalk">
                    <span class="inline-flex items-center gap-2"><i data-lucide="globe" class="w-3.5 h-3.5"></i><span>Live URL</span></span>
                    <span class="text-[10px] text-muted">Soon</span>
               </button>`;

        return githubEl + liveEl;
    }

    const cellCls = "group/link h-10 px-2.5 sm:px-4 font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.08em] sm:tracking-[0.1em] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap";
    const githubCell = hasGithub
        ? `<a href="${project.githubUrl}" target="_blank" rel="noopener noreferrer"
                onclick="event.stopPropagation()"
                aria-label="${project.title} GitHub repository"
                class="${cellCls} text-secondary hover:bg-chalk hover:text-void">
                ${PROJECT_GITHUB_SVG}
                <span>GitHub</span>
                <i data-lucide="arrow-up-right" class="w-3 h-3 opacity-60 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"></i>
           </a>`
        : `<button type="button" onclick="handleMissingProjectUrl(event, 'github', ${realIdx})"
                aria-label="${project.title} GitHub link coming soon"
                class="${cellCls} text-muted hover:bg-elevated hover:text-chalk">
                ${PROJECT_GITHUB_SVG}
                <span>GitHub</span>
           </button>`;

    const liveCell = hasLive
        ? `<a href="${project.liveUrl}" target="_blank" rel="noopener noreferrer"
                onclick="event.stopPropagation()"
                aria-label="${project.title} live website"
                class="${cellCls} text-chalk hover:bg-chalk hover:text-void">
                <i data-lucide="globe" class="w-3.5 h-3.5"></i>
                <span>Live</span>
                <i data-lucide="arrow-up-right" class="w-3 h-3 opacity-75 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"></i>
           </a>`
        : `<button type="button" onclick="handleMissingProjectUrl(event, 'live', ${realIdx})"
                aria-label="${project.title} live URL coming soon"
                class="${cellCls} text-muted hover:bg-elevated hover:text-chalk">
                <i data-lucide="globe" class="w-3.5 h-3.5"></i>
                <span>Live</span>
                <i data-lucide="arrow-up-right" class="w-3 h-3 opacity-45"></i>
           </button>`;

    return `
        <div class="border-t border-[var(--border-subtle)] bg-void/55 grid grid-cols-2 divide-x divide-[var(--border-subtle)]">
            ${githubCell}
            ${liveCell}
        </div>
    `;
}

function getCategoryCount(cat) {
    if (cat === "All") return projects.length;
    return projects.filter((p) => p.categories.includes(cat)).length;
}

function renderFilters() {
    const filterBar = document.getElementById("filterBar");
    if (!filterBar) return;

    filterBar.innerHTML = categories.map((cat) => {
        const isActive = cat === appState.activeCategory;
        const count = getCategoryCount(cat);
        return `
            <button type="button" onclick="setCategory('${cat}')"
                aria-pressed="${isActive}"
                class="shrink-0 h-9 px-3.5 font-mono text-[11px] sm:text-xs uppercase tracking-[0.1em] border transition-colors inline-flex items-center gap-2 cursor-pointer ${
                    isActive
                        ? "bg-chalk text-void border-chalk font-semibold"
                        : "bg-void text-secondary border-[var(--border-default)] hover:text-chalk hover:border-chalk"
                }">
                <span>${cat}</span>
                <span class="tabular-nums text-[10px] ${isActive ? "text-void/70" : "text-muted"}">${count}</span>
            </button>
        `;
    }).join("");
}

function renderProjects() {
    const track = document.getElementById("projectsTrack");
    const countLabel = document.getElementById("projectCountLabel");
    if (!track) return;

    const filtered = appState.activeCategory === "All"
        ? projects
        : projects.filter((p) => p.categories.includes(appState.activeCategory));

    track.innerHTML = filtered.map((project) => {
        const realIdx = projects.findIndex((item) => item.num === project.num);
        const widthClass = project.featured
            ? "w-[86%] sm:w-[370px] lg:w-[400px]"
            : "w-[84%] sm:w-[345px] lg:w-[365px]";
        const featuredTopBar = project.featured
            ? `<div class="h-[2px] w-full bg-chalk"></div>`
            : "";
        const headerBg = project.featured ? "draft-hatch" : "";

        return `
            <article role="button" tabindex="0"
                data-project-index="${realIdx}"
                aria-label="Inspect ${project.title}"
                onclick="openProjectModal(${realIdx})"
                onkeydown="handleProjectCardKeydown(event, ${realIdx})"
                class="editorial-card project-card ${project.featured ? "is-featured" : ""} snap-start shrink-0 ${widthClass} flex flex-col justify-between min-h-[336px] group overflow-hidden">
                <div>
                    ${featuredTopBar}
                    <div class="relative px-6 pt-5 pb-4 border-b border-dashed border-[var(--border-default)] ${headerBg} flex items-center justify-between overflow-hidden">
                        <!-- Subtle oversized watermark index -->
                        <span aria-hidden="true"
                            class="pointer-events-none select-none absolute -right-1 -bottom-3 font-display font-bold text-6xl leading-none text-chalk/[0.068] tabular-nums">
                            ${project.num}
                        </span>
                        <div class="relative z-10 flex items-center gap-2.5 flex-wrap">
                            <span class="font-mono text-[11px] uppercase tracking-[0.12em] text-muted tabular-nums">PROJ_${project.num}</span>
                            ${project.featured
                                ? `<span class="px-1.5 py-0.5 bg-chalk text-void font-mono text-[10px] font-semibold uppercase tracking-[0.1em]">Featured</span>`
                                : ""}
                        </div>
                        <span class="relative z-10 w-9 h-9 border border-[var(--border-default)] bg-void group-hover:bg-chalk group-hover:text-void group-hover:border-chalk flex items-center justify-center text-chalk transition-colors shrink-0">
                            <i data-lucide="${project.icon}" class="w-4 h-4"></i>
                        </span>
                    </div>

                    <div class="px-6 pt-5">
                        <h3 class="font-display text-xl font-bold text-chalk mb-2.5 leading-snug tracking-[-0.015em]">
                            ${project.title}
                        </h3>
                        <p class="text-sm text-secondary leading-[1.66]">
                            ${project.description}
                        </p>
                    </div>
                </div>

                <div class="mt-6">
                    <div class="px-6 pb-4 pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                        <div class="flex flex-wrap gap-1.5 min-w-0">
                            ${project.categories.map((c) => `<span class="px-2 py-0.5 border border-[var(--border-subtle)] bg-void font-mono text-[10px] uppercase tracking-[0.06em] text-secondary whitespace-nowrap">${c}</span>`).join("")}
                        </div>
                        <span class="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-muted group-hover:text-chalk transition-colors shrink-0">
                            <span class="hidden sm:inline">Details</span>
                            <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"></i>
                        </span>
                    </div>
                    ${buildProjectActionMarkup(project, realIdx, "card")}
                </div>
            </article>
        `;
    }).join("");

    if (countLabel) {
        countLabel.textContent = `Showing ${filtered.length} of ${projects.length} builds`;
    }

    if (window.lucide) lucide.createIcons();
    updateSliderControls();
}

function handleProjectCardKeydown(event, idx) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openProjectModal(idx);
    }
}

function setCategory(cat) {
    appState.activeCategory = cat;
    renderFilters();
    renderProjects();
    const track = document.getElementById("projectsTrack");
    if (track) {
        track.scrollTo({ left: 0, behavior: "smooth" });
        setTimeout(updateSliderControls, 320);
    }
}

function scrollProjects(direction) {
    const track = document.getElementById("projectsTrack");
    if (!track) return;
    const step = Math.max(320, Math.min(410, track.clientWidth * 0.72));
    track.scrollBy({ left: step * direction, behavior: "smooth" });
}

function updateSliderControls() {
    const track = document.getElementById("projectsTrack");
    const prevBtn = document.getElementById("sliderPrevBtn");
    const nextBtn = document.getElementById("sliderNextBtn");
    const progressBar = document.getElementById("trackProgressBar");
    if (!track) return;

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const current = track.scrollLeft;

    if (prevBtn) prevBtn.disabled = current <= 4;
    if (nextBtn) nextBtn.disabled = current >= maxScroll - 4 || maxScroll <= 4;

    if (progressBar) {
        if (maxScroll <= 4) {
            progressBar.style.width = "100%";
            progressBar.style.transform = "translateX(0)";
        } else {
            const visibleRatio = Math.max(0.16, track.clientWidth / track.scrollWidth);
            const pct = current / maxScroll;
            const widthPct = visibleRatio * 100;
            const maxLeftPct = 100 - widthPct;
            progressBar.style.width = `${widthPct.toFixed(2)}%`;
            progressBar.style.transform = `translateX(${((pct * maxLeftPct) / widthPct * 100).toFixed(2)}%)`;
        }
    }
}

/* Mouse drag-to-scroll with inertia & keyboard arrows on horizontal project track */
function initTrackInteractions() {
    const track = document.getElementById("projectsTrack");
    if (!track) return;

    let scrollRaf = null;
    const onScroll = () => {
        if (scrollRaf === null) {
            scrollRaf = requestAnimationFrame(() => {
                scrollRaf = null;
                updateSliderControls();
            });
        }
    };

    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateSliderControls, { passive: true });

    track.addEventListener("keydown", (e) => {
        if (e.target !== track) return;
        if (e.key === "ArrowRight") {
            e.preventDefault();
            scrollProjects(1);
        } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            scrollProjects(-1);
        }
    });

    let isPointerDown = false;
    let hasDragged = false;
    let suppressClick = false;
    let startX = 0;
    let startScrollLeft = 0;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;
    let inertiaRaf = null;

    const stopInertia = () => {
        if (inertiaRaf !== null) {
            cancelAnimationFrame(inertiaRaf);
            inertiaRaf = null;
        }
        track.classList.remove("is-dragging");
    };

    track.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        stopInertia();
        isPointerDown = true;
        hasDragged = false;
        suppressClick = false;
        startX = e.clientX;
        lastX = e.clientX;
        lastTime = performance.now();
        velocityX = 0;
        startScrollLeft = track.scrollLeft;
    });

    window.addEventListener("pointermove", (e) => {
        if (!isPointerDown) return;
        const delta = e.clientX - startX;
        const now = performance.now();
        const dt = Math.max(8, now - lastTime);

        if (Math.abs(delta) > 5) {
            hasDragged = true;
            suppressClick = true;
            track.classList.add("is-dragging");
        }

        if (hasDragged) {
            // Instant 1:1 tracking with no scroll-smooth lag
            track.scrollLeft = startScrollLeft - delta;
            const instVel = (lastX - e.clientX) / dt; // px per ms
            velocityX = velocityX * 0.4 + instVel * 0.6;
        }

        lastX = e.clientX;
        lastTime = now;
    }, { passive: true });

    const endDrag = () => {
        if (!isPointerDown) return;
        isPointerDown = false;

        if (!hasDragged) return;

        // Clear trailing click guard cleanly without blocking next deliberate click
        setTimeout(() => { suppressClick = false; }, 120);

        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let speed = velocityX * 16.67; // px per 60fps frame

        if (prefersReduced || Math.abs(speed) < 0.8) {
            track.classList.remove("is-dragging");
            return;
        }

        const coast = () => {
            track.scrollLeft += speed;
            speed *= 0.93;
            const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
            if (Math.abs(speed) < 0.4 || track.scrollLeft <= 0 || track.scrollLeft >= maxScroll) {
                inertiaRaf = null;
                track.classList.remove("is-dragging");
                return;
            }
            inertiaRaf = requestAnimationFrame(coast);
        };

        inertiaRaf = requestAnimationFrame(coast);
    };

    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    // Cancel drag coast immediately when user begins a wheel/trackpad or touch scroll
    track.addEventListener("wheel", stopInertia, { passive: true });
    track.addEventListener("touchstart", stopInertia, { passive: true });

    // Prevent accidental card click immediately after dragging
    track.addEventListener("click", (e) => {
        if (suppressClick) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick = false;
        }
    }, true);
}

/* ==================== PROJECT QUICK-VIEW MODAL ==================== */
function openProjectModal(index) {
    const project = projects[index];
    if (!project) return;
    appState.activeProjectIndex = index;
    appState.lastFocusedElement = document.activeElement;

    document.getElementById("projectModalNum").textContent = `PROJ_${project.num}`;
    document.getElementById("projectModalTitle").textContent = project.title;
    document.getElementById("projectModalDesc").textContent = project.description;

    const badge = document.getElementById("projectModalFeaturedBadge");
    badge.classList.toggle("hidden", !project.featured);

    const iconWrap = document.getElementById("projectModalIconWrap");
    iconWrap.innerHTML = `<i data-lucide="${project.icon}" class="w-5 h-5"></i>`;

    const tagsEl = document.getElementById("projectModalTags");
    tagsEl.innerHTML = project.categories
        .map((c) => `<span class="px-2.5 py-1 border border-[var(--border-default)] bg-surface font-mono text-xs uppercase tracking-[0.08em] text-chalk">${c}</span>`)
        .join("");

    const linksEl = document.getElementById("projectModalLinks");
    if (linksEl) {
        linksEl.innerHTML = buildProjectActionMarkup(project, index, "modal");
    }

    document.getElementById("projectModalPromptHint").textContent =
        `Want the quick summary behind ${project.title}? Jump into Ask Me ? for context on its domain (${project.categories.join(" + ")}).`;

    document.getElementById("askAboutProjectBtn").onclick = () => {
        closeProjectModal(false);
        openAskWithPrompt(`Tell me about ${project.title}`);
    };

    const modal = document.getElementById("projectModal");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    if (window.lucide) lucide.createIcons();

    const closeBtn = modal.querySelector('button[aria-label="Close project details"]');
    if (closeBtn) closeBtn.focus();
}

function stepProjectModal(delta) {
    const nextIndex = (appState.activeProjectIndex + delta + projects.length) % projects.length;
    openProjectModal(nextIndex);
}

function closeProjectModal(restoreFocus = true) {
    const modal = document.getElementById("projectModal");
    if (!modal || !modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!document.getElementById("askModal").classList.contains("is-open")) {
        document.body.style.overflow = "";
    }
    if (restoreFocus && appState.lastFocusedElement && typeof appState.lastFocusedElement.focus === "function") {
        appState.lastFocusedElement.focus();
    }
}
