/* ==================== TAILWIND CDN THEME CONFIG ==================== */
tailwind.config = {
    theme: {
        extend: {
            fontFamily: {
                display: ['"Space Grotesk"', 'sans-serif'],
                mono: ['"JetBrains Mono"', 'monospace'],
                hand: ['"Caveat"', 'cursive'],
            },
            colors: {
                void: 'rgb(var(--bg-void-rgb) / <alpha-value>)',
                surface: 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
                elevated: 'rgb(var(--bg-elevated-rgb) / <alpha-value>)',
                chalk: 'rgb(var(--ink-primary-rgb) / <alpha-value>)',
                secondary: 'rgb(var(--ink-secondary-rgb) / <alpha-value>)',
                muted: 'rgb(var(--ink-muted-rgb) / <alpha-value>)',
            },
        },
    },
};
