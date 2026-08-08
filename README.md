# Portfolio v4

A modern, airy, responsive portfolio website for Hethusha Umanga Seneviratne, showcasing spatial design work across exhibitions, sales centres, pavilions, and corporate environments.

- **Design language:** Inspired by [aircenter.space](https://aircenter.space) — large typography, expansive negative space, architectural precision.
- **Data source:** Static JSON (`data/projects.json`) + local image gallery (`projects/`).
- **No external build toolchain — no build step needed.**
- **Deployed via GitHub Pages** from the `gh-pages` branch.

### File Structure

```
portfolio4/
├── index.html          # Single-file template + semantic markup
├── data/
│   ├── projects.json   # 32 portfolio projects (same content as v1)
│   └── manifest.json   # Gallery image index
├── projects/           # All 32 project folders, 388 images
└── assets/
    ├── css/main.css    # Aircenter-inspired dark theme, responsive
    └── js/app.js       # Vanilla JS: filtering, modal, lightbox, pager
```

This is a **separate entity** from `portfolio-repo`. The original repository remains untouched.
