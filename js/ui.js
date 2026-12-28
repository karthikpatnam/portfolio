/* ==================== UI UTILITIES, NAV & SCROLL EFFECTS ==================== */
function setMobileMenuOpen(open) {
    const menu = document.getElementById("mobileMenu");
    const btn = document.getElementById("mobileMenuBtn");
    if (!menu || !btn) return;
    menu.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.innerHTML = `<i data-lucide="${open ? "x" : "menu"}" class="w-4 h-4"></i>`;
    if (window.lucide) lucide.createIcons();
}

function showToast(message) {
    const toast = document.getElementById("toast");
    const msgEl = document.getElementById("toastMessage");
    if (!toast || !msgEl) return;

    msgEl.textContent = message;
    toast.classList.add("is-open");

    clearTimeout(appState.toastTimer);
    appState.toastTimer = setTimeout(() => {
        toast.classList.remove("is-open");
    }, 2600);
}

async function copyEmail() {
    const label = document.getElementById("copyEmailLabel");
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(CONTACT_EMAIL);
        } else {
            const temp = document.createElement("textarea");
            temp.value = CONTACT_EMAIL;
            temp.style.position = "fixed";
            temp.style.opacity = "0";
            document.body.appendChild(temp);
            temp.select();
            document.execCommand("copy");
            temp.remove();
        }
        showToast(`Copied: ${CONTACT_EMAIL}`);
        if (label) {
            label.textContent = "Copied";
            setTimeout(() => { label.textContent = "Copy Email"; }, 2000);
        }
    } catch {
        showToast(CONTACT_EMAIL);
    }
}

function updateActiveNavState() {
    const links = document.querySelectorAll("[data-nav-link]");
    links.forEach((link) => {
        const key = link.getAttribute("data-nav-link");
        link.classList.toggle("is-active", Boolean(appState.activeSectionId) && key === appState.activeSectionId);
    });
}

function initScrollEffects() {
    const header = document.getElementById("siteHeader");
    const progress = document.getElementById("scrollProgress");
    const sections = ["work", "journey", "about", "why-me"]
        .map((id) => document.getElementById(id))
        .filter(Boolean);

    const onScroll = () => {
        const y = window.scrollY;
        if (header) header.classList.toggle("is-scrolled", y > 24);

        if (progress) {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
            progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }

        // Scroll spy
        const marker = y + window.innerHeight * 0.34;
        let current = "";
        for (const sec of sections) {
            if (sec.offsetTop <= marker) current = sec.id;
        }
        if (current !== appState.activeSectionId) {
            appState.activeSectionId = current;
            updateActiveNavState();
        }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
}

function initScrollReveals() {
    const els = document.querySelectorAll("[data-reveal]");
    if (!els.length) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
        els.forEach((el) => el.classList.add("is-visible"));
        return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    els.forEach((el) => observer.observe(el));
}

function initJourneyTimeline() {
    const timeline = document.getElementById("journeyTimeline");
    const track = document.getElementById("journeyTrack");
    const progressLine = document.getElementById("journeyProgressLine");
    if (!timeline || !track || !progressLine) return;

    const diamonds = Array.from(timeline.querySelectorAll("[data-journey-diamond]"));
    if (!diamonds.length) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
        progressLine.style.transform = "scaleY(1)";
        diamonds.forEach((d) => d.classList.add("is-active"));
        return;
    }

    let ticking = false;

    const update = () => {
        ticking = false;
        const timelineRect = timeline.getBoundingClientRect();
        const firstRect = diamonds[0].getBoundingClientRect();
        const firstCenterOffset = (firstRect.top + firstRect.height / 2) - timelineRect.top;

        // Anchor track precisely from the first diamond's center to the bottom of the timeline
        const trackHeight = Math.max(0, timelineRect.height - firstCenterOffset - 12);
        track.style.top = `${firstCenterOffset.toFixed(1)}px`;
        track.style.height = `${trackHeight.toFixed(1)}px`;

        // Progress fills smoothly as the viewport reading line sweeps through #journey
        const triggerY = window.innerHeight * 0.62;
        const trackTop = timelineRect.top + firstCenterOffset;
        const filledPx = Math.min(trackHeight, Math.max(0, triggerY - trackTop));
        const ratio = trackHeight > 0 ? filledPx / trackHeight : 0;

        progressLine.style.transform = `scaleY(${ratio.toFixed(4)})`;

        const fillBottomY = trackTop + filledPx;
        diamonds.forEach((d) => {
            const rect = d.getBoundingClientRect();
            const centerY = rect.top + rect.height / 2;
            d.classList.toggle("is-active", fillBottomY >= centerY - 2);
        });
    };

    const requestUpdate = () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
        }
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    window.addEventListener("orientationchange", requestUpdate, { passive: true });
    window.addEventListener("load", requestUpdate, { passive: true });
    if ("ResizeObserver" in window) {
        const ro = new ResizeObserver(requestUpdate);
        ro.observe(timeline);
    }
    requestUpdate();
}
