---
"@materials3d/element": patch
---

`<materials-3d>` no longer writes an inline `display: block` onto itself when it connects. An inline style outranks every stylesheet rule, so page CSS that hid the element (to hold back its lazy start until a panel opens, say) never applied, and the scene mounted while it was meant to be hidden. The default now comes from a `:host { display: block }` rule in a closed shadow root that holds a single slot, so what the element renders stays in the light DOM. Any page rule that sets `display` overrides it, one in a cascade layer (Tailwind 4's `hidden`) or of zero specificity included, and an element nothing styles is still a block. The sheet is constructed and adopted, so a strict CSP `style-src` does not block it. Browsers without constructable stylesheets (Safari before 16.4) keep the old inline default. A `display: none !important` written to get around the old behaviour can go back to a plain `display: none`.
