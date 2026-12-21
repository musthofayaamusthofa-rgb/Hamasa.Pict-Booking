# Antislop Quick Audit Checklist

Use this checklist when reviewing or refactoring any file in the project.

## UI & Layout
- [ ] Zero generic SaaS gradients, neon glows, or decorative blur blobs.
- [ ] Zero emojis used as UI icons or section heading ornaments.
- [ ] Palette strictly adheres to project design tokens (no stray Tailwind blue/indigo/purple defaults).
- [ ] Typography follows editorial heading + clean sans body pairing without arbitrary font overrides.
- [ ] Badges/pills are used sparingly and carry real functional meaning.
- [ ] Whitespace, alignment, and card padding follow a consistent rhythm across mobile and desktop.
- [ ] Animations are restrained and functional (no gratuitous bounce/pulse/float).

## Code Quality
- [ ] No unused imports, dead variables, or commented-out JSX blocks.
- [ ] No single-use wrapper functions or unnecessary indirection.
- [ ] Derived values are computed inline instead of synced via `useEffect` + `useState`.
- [ ] No obvious/narrating comments; remaining comments explain non-obvious constraints or business logic.
- [ ] All referenced assets, routes, and data fields actually exist in the repo.

## Copy & Microcopy
- [ ] Zero filler intros or generic marketing clichés (*"momen tak terlupakan"*, *"solusi terbaik"*, *"elevate"*, *"seamless"*).
- [ ] Labels, buttons, and error messages are short, specific, and natural.
- [ ] No repetitive **Bold Title: filler sentence** triplets unless genuine structured specs.

## Verification
- [ ] `npm run build` passes with zero errors.
