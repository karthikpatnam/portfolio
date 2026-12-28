/* ==================== MARQUEE, HERO ARTWORK, ABOUT TABS & APP BOOTSTRAP ==================== */
function buildMarquee() {
    const track = document.getElementById("marqueeTrack");
    if (!track) return;

    const buildHalf = (hidden) => {
        const group = document.createElement("div");
        group.className = "flex items-center shrink-0";
        if (hidden) group.setAttribute("aria-hidden", "true");

        // 4 repeats per half guarantees zero empty gaps on 4K ultrawides
        for (let r = 0; r < 4; r++) {
            marqueeItems.forEach((label) => {
                const span = document.createElement("span");
                span.className = "px-5 sm:px-7 whitespace-nowrap";
                span.textContent = label;
                group.appendChild(span);

                const star = document.createElement("span");
                star.className = "text-muted text-[11px] shrink-0";
                star.textContent = "✦";
                group.appendChild(star);
            });
        }
        return group;
    };

    track.innerHTML = "";
    track.appendChild(buildHalf(false));
    track.appendChild(buildHalf(true));
}

function animateScribbleSvg() {
    const paths = document.querySelectorAll("#scribbleSvg .scribble-stroke");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!paths.length) return;

    paths.forEach((path, i) => {
        const len = path.getTotalLength ? Math.ceil(path.getTotalLength()) + 4 : 1200;
        path.style.strokeDasharray = `${len}`;
        if (reducedMotion) {
            path.style.strokeDashoffset = "0";
            return;
        }
        path.style.strokeDashoffset = `${len}`;
        const duration = 0.95 + (i % 5) * 0.14;
        const delay = 0.04 + i * 0.03;
        path.style.transition = `stroke-dashoffset ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`;
    });

    if (!reducedMotion) {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                paths.forEach((path) => {
                    path.style.strokeDashoffset = "0";
                });
            });
        });
    }
}

/* Subtle pointer parallax on the hero specimen plate */
function initSpecimenParallax() {
    const plate = document.getElementById("specimenPlate");
    const flipCard = document.getElementById("specimenFlipCard");
    const art = document.getElementById("scribbleParallax");
    if (!plate || !art || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    plate.addEventListener("pointermove", (e) => {
        if (flipCard && flipCard.classList.contains("is-flipped")) return;
        const rect = plate.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        art.style.transform = `translate3d(${(nx * 14).toFixed(2)}px, ${(ny * 12).toFixed(2)}px, 0) rotate(${(nx * -3.2).toFixed(2)}deg)`;
    });

    plate.addEventListener("pointerleave", () => {
        art.style.transform = "translate3d(0, 0, 0) rotate(0deg)";
    });
}

/* ==================== 3D "WHO AM I ?" FLIP CARD ==================== */
function setSpecimenFlipped(flipped, moveFocus = false) {
    const card = document.getElementById("specimenFlipCard");
    const front = document.getElementById("specimenPlate");
    const back = document.getElementById("specimenBack");
    const flipBackBtn = document.getElementById("flipBackBtn");
    const art = document.getElementById("scribbleParallax");
    if (!card || !front || !back) return;

    card.classList.toggle("is-flipped", flipped);
    front.setAttribute("aria-expanded", String(flipped));
    back.setAttribute("aria-hidden", String(!flipped));

    if (flipped) {
        front.setAttribute("inert", "");
        back.removeAttribute("inert");
        if (art) art.style.transform = "translate3d(0, 0, 0) rotate(0deg)";
        if (moveFocus && flipBackBtn) setTimeout(() => flipBackBtn.focus(), 220);
    } else {
        back.setAttribute("inert", "");
        front.removeAttribute("inert");
        if (moveFocus) setTimeout(() => front.focus(), 220);
    }
}

function initSpecimenFlip() {
    const card = document.getElementById("specimenFlipCard");
    const front = document.getElementById("specimenPlate");
    const back = document.getElementById("specimenBack");
    const flipBackBtn = document.getElementById("flipBackBtn");
    const flipAskBtn = document.getElementById("flipAskBtn");
    if (!card || !front || !back) return;

    front.addEventListener("click", () => {
        setSpecimenFlipped(true, true);
    });

    if (flipBackBtn) {
        flipBackBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            setSpecimenFlipped(false, true);
        });
    }

    if (flipAskBtn) {
        flipAskBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            openAskModal();
        });
    }

    // Allow tapping anywhere on the back card surface (outside buttons) to flip back
    back.addEventListener("click", () => {
        setSpecimenFlipped(false, true);
    });

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        const askOpen = document.getElementById("askModal")?.classList.contains("is-open");
        const projectOpen = document.getElementById("projectModal")?.classList.contains("is-open");
        if (!askOpen && !projectOpen && card.classList.contains("is-flipped")) {
            setSpecimenFlipped(false, true);
        }
    });
}

/* ==================== HERO UNDERLINE HOVER RE-DRAW ==================== */
function initHeroUnderlineHover() {
    const headline = document.getElementById("heroHeadline");
    const svg = document.getElementById("heroUnderline");
    const path = svg ? svg.querySelector("path") : null;
    if (!headline || !svg || !path) return;

    const len = path.getTotalLength ? Math.ceil(path.getTotalLength()) + 4 : 420;
    svg.style.setProperty("--path-len", `${len}`);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let isAnimating = false;
    const triggerRedraw = () => {
        if (isAnimating) return;
        isAnimating = true;
        svg.classList.remove("is-intro-draw", "is-redrawing");
        void svg.getBoundingClientRect();
        svg.classList.add("is-redrawing");
    };

    path.addEventListener("animationend", (e) => {
        if (e.animationName === "drawStroke") {
            svg.classList.remove("is-intro-draw");
        }
        if (e.animationName === "inkRedraw") {
            svg.classList.remove("is-redrawing");
            isAnimating = false;
        }
    });

    headline.addEventListener("pointerenter", triggerRedraw);
}

/* ==================== GLOBAL EVENTS & INIT ==================== */
function initGlobalEvents() {
    const askModal = document.getElementById("askModal");
    const projectModal = document.getElementById("projectModal");
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");

    if (askModal) {
        askModal.addEventListener("click", (e) => {
            if (e.target.id === "askModal") closeAskModal();
        });
    }

    if (projectModal) {
        projectModal.addEventListener("click", (e) => {
            if (e.target.id === "projectModal") closeProjectModal();
        });
    }

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener("click", () => {
            const menu = document.getElementById("mobileMenu");
            setMobileMenuOpen(!menu.classList.contains("is-open"));
        });
    }

    document.querySelectorAll(".mobile-nav-link").forEach((link) => {
        link.addEventListener("click", () => setMobileMenuOpen(false));
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth >= 768) setMobileMenuOpen(false);
    }, { passive: true });

    document.addEventListener("keydown", (e) => {
        const askOpen = askModal && askModal.classList.contains("is-open");
        const projectOpen = projectModal && projectModal.classList.contains("is-open");

        if (e.key === "Escape") {
            if (askOpen) closeAskModal();
            else if (projectOpen) closeProjectModal();
            else setMobileMenuOpen(false);
        } else if (projectOpen && !askOpen) {
            if (e.key === "ArrowRight") stepProjectModal(1);
            if (e.key === "ArrowLeft") stepProjectModal(-1);
        }
    });
}

window.addEventListener("DOMContentLoaded", () => {
    buildMarquee();
    renderFilters();
    renderProjects();
    initTrackInteractions();
    initScrollEffects();
    initScrollReveals();
    initJourneyTimeline();
    initSpecimenParallax();
    initSpecimenFlip();
    initHeroUnderlineHover();
    initGlobalEvents();
    animateScribbleSvg();
    if (window.lucide) lucide.createIcons();
});
