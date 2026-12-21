---
name: antislop
description: >-
  Anti-slop / unslop discipline for UI design, React/TypeScript code, and editorial copy.
  Activate whenever building, redesigning, auditing, or refactoring UI components, pages,
  copywriting, or code—or whenever the user asks to "antislop", "unslop", clean up generic
  AI patterns, or elevate visual and code craft.
---

# Antislop / Unslop Discipline

Eliminate generic AI-generated patterns ("AI slop") across **UI design**, **code**, and **copywriting** in this project. Every visual choice, line of code, and sentence must be intentional, grounded in the actual product, and free of template clichés.

## When to Apply

- Creating or redesigning any page, modal, card, form, or landing section.
- Writing or refining UI microcopy, headings, descriptions, or documentation.
- Refactoring or reviewing React/TypeScript/Tailwind code for bloat and over-engineering.
- Explicitly requested via "antislop", "unslop", or "hilangkan kesan AI".

---

## 1. UI & Visual Design Anti-Slop

**Reject generic AI web tropes:**
- **No cliché gradients or neon glows**: Never use purple/indigo/cyan SaaS gradients, ambient glowing blobs, or gratuitous glassmorphism (`backdrop-blur` over noisy backgrounds).
- **No emoji-as-UI-icons**: Do not decorate headings, buttons, or bullet lists with scattered emojis (✨🚀🔥💡). Use crisp Lucide icons sparingly or clean typography.
- **No cookie-cutter bento/3-card grids**: Avoid defaulting to symmetrical 3-column icon-in-a-circle cards with identical 2-line captions. Match layout structure to real content hierarchy.
- **No badge & pill overload**: Do not slap rounded pill tags (`"Terpopuler"`, `"Premium"`, `"Terbaik"`) on every card. Reserve badges for genuine functional status or a single clear focal highlight.
- **No arbitrary visual drift**: Respect the project's established palette, typography, spacing rhythm, and surface hierarchy (see `AGENTS.md`). Avoid raw `#000000` black, harsh neon accents, or mixing unrelated font families.
- **No decorative motion**: Every transition must serve feedback or spatial orientation. Avoid bouncing icons, floating animations, or slow staggered fades that delay interaction.

**Enforce intentional craft:**
- Establish clear typographic hierarchy (editorial serif headings paired with clean geometric sans body) with deliberate whitespace and alignment.
- Use subtle hairline borders and soft ambient elevation instead of heavy drop shadows or thick colored outlines.
- Design for mobile-first thumb ergonomics and real content lengths (Indonesian labels can be longer than English—verify wrapping and truncation).

---

## 2. Code & Engineering Anti-Slop

**Reject over-engineered and robotic code:**
- **No speculative abstractions**: Do not create single-caller helper wrappers, premature factories, or unused generic types.
- **No narrating comments**: Delete comments that merely restate the next line (`// Set loading to true`, `// Render button`). Comment *why* only when business rules or edge cases are non-obvious.
- **No dead code or ghost state**: Remove unused imports, variables, props, commented-out JSX blocks, and redundant `useEffect` hooks that can be derived during render.
- **No hallucinated APIs**: Verify every imported icon, utility, prop, and data field against actual files in `src/` before using it.
- **Keep diffs tight**: Touch only what is needed for the task; do not reformat or rewrite unrelated files.

---

## 3. Copywriting & Microcopy Anti-Slop

**Reject robotic AI phrasing (Indonesian & English):**
- **No throat-clearing intros**: Cut filler openings like *"Di era digital saat ini..."*, *"Selamat datang di pengalaman terbaik..."*, *"In today's fast-paced world..."*.
- **Ban overused AI buzzwords**: Avoid *"hadir untuk memenuhi kebutuhan Anda"*, *"abadikan momen berharga"*, *"tak terlupakan"*, *"solusi terbaik"*, *"delve"*, *"elevate"*, *"seamless"*, *"robust"*, *"tapestry"*, *"curated experience"*.
- **Break forced symmetry**: Do not force every section into a 3-item bullet list with **Bold Lead-in: generic explanation** structure.
- **Be concrete and editorial**: State specific facts (duration, capacity, studio rules, exact pricing, clear CTA) in warm, restrained, natural Indonesian.

---

## 4. Unslop Audit Workflow

When auditing or cleaning up an existing component or page:

1. **Read the target files** completely before editing.
2. **Run the quick audit** using [references/checklist.md](./references/checklist.md) to flag UI, code, and copy slop.
3. **Apply focused edits**:
   - Strip decorative clutter (extra badges, emojis, redundant borders/shadows, filler copy).
   - Tighten layout hierarchy, spacing, and typography alignment.
   - Simplify redundant React state, effects, and boilerplate.
4. **Verify**:
   - Run production build (`npm run build`) to ensure zero TypeScript or bundler errors.
   - Confirm no existing booking rules, studio data, or interactive flows were broken.
