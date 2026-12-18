# SR Collection — Mocha Brown & Light Taupe Theme

## Surface model
- **Page canvas:** Mocha Brown `#4B3029` (body and main background). Text on the canvas is ivory `#F3EAE0` or light taupe `#D8C5B2`.
- **Content cards and panels:** Light Taupe `#D8C5B2` with mocha text (`.card`).
- **Inputs, notices, table rows, highlights:** Soft highlight `#E7D9CB`.
- **Image frames:** Warm Taupe `#C8B39F`.
- **Secondary dark sections and bottom bars:** Coffee Brown `#705044`.
- **Accents, borders, focus rings:** Muted Caramel `#A98269` (`#8F6B56` where text needs more contrast).
- **Status colours:** success, warning and error keep their semantic hues, on tinted backgrounds.
- **White:** no white surfaces anywhere. `paper` is an alias for the soft highlight.

## Where to change things
- **Colours:** `tailwind.config.js`. Legacy token names (`ink`, `gold`, `wine`, `sage`, `cream`, `sand`) are remapped to the palette, so existing classes follow it.
- **Global styles, buttons, inputs, cards, homepage, welcome screen:** `src/index.css`.
- **Fonts:** headings Cormorant Garamond (`font-display`), body Inter (`font-body`), set in `index.html` and `tailwind.config.js`.
- **Navigation:** `src/components/Header.tsx`. The desktop nav shows at 1280px and up; below that the hamburger menu lists the same links.

Fabric, garment and mannequin rendering colours are intentionally unchanged, so the Customization Studio previews and product imagery are unaffected.

## Verification
A rendering audit (Playwright) checks each visible element's background and text contrast on every public page at desktop and mobile widths. It reports zero white surfaces and zero text below WCAG AA contrast.
