# Karthik Patnam — Portfolio

Static, zero-build portfolio structured into clear HTML, CSS, and JavaScript modules so it works both when opened directly (`index.html`) and when deployed to any static host.

## Structure

```text
Portfolio/
├── index.html              # Semantic page markup & layout sections
├── css/
│   ├── tokens.css          # Color/typography tokens, base resets, textures & scrollbars
│   ├── components.css      # Header, drawer, buttons, cards, timeline, tabs, modals & toast
│   └── animations.css      # Keyframes, SVG ink draws, marquee, reveals & reduced-motion
└── js/
    ├── tailwind.config.js  # Tailwind CDN font and color token mapping
    ├── data.js             # Editable content (projects, categories, marquee, email) & shared state
    ├── ui.js               # Mobile menu, toast, copy email, scroll progress/spy & reveals
    ├── projects.js         # Category filters, horizontal slider, drag scroll & quick-view modal
    ├── ask.js              # Interactive "Ask Me ?" Q&A modal & mock replies
    └── main.js             # Marquee, scribble animation, parallax, About tabs & bootstrap
```

## Common Edits

- **Add/edit a project or links:** Update `projects` (`githubUrl`, `liveUrl`, and `categories` if needed) in `js/data.js`.
- **Change contact email or marquee roles:** Update `CONTACT_EMAIL` or `marqueeItems` in `js/data.js`.
- **Adjust Q&A chatbot or connect an LLM proxy:** Edit intents/responses in `js/ask.js`, or set `ASK_API_ENDPOINT` to a serverless proxy URL (never put API keys in frontend JS).
- **Tweak palette or typography:** Edit `:root` variables in `css/tokens.css`.
- **Update journey notes, timeline, or bio:** Edit the corresponding sections in `index.html`.
