# CIN checker

A one-page web app for FileSure's take-home project. Someone pastes CINs and LLPINs, one per line, and sees what each one means. The audience is chartered accountants, lawyers and business owners in India.

Read `CIN_SPEC.md` (the rules) and `BUILDPLAN.md` (the order of work) before writing code.

**Hard deadline: tonight, 11:59 pm IST. Code freeze is 10:50 pm.**

## Stack

Vite, React, TypeScript (strict), plain CSS with custom properties, Vitest. Deployed on Vercel. No backend, UI library, analytics or login. Ask before adding any dependency.

## Structure

- `src/lib/`: pure functions, no React. `codes.ts` (tables), `parse.ts` (cleaning and splitting), `check.ts` (validation), `csv.ts`
- `src/components/`: UI only. No validation rules here
- `src/lib/*.test.ts`: tests
- `ai-chats/`: exported chats

## Working rules

- Work one phase at a time. At the end of each: run `npm test` and `npm run build`, commit, push, then stop. Tell Aarsh in 3 lines or fewer what changed and what to look at.
- Never change a test to make it pass unless the test contradicts `CIN_SPEC.md`. Say so if it does.
- Do not invent codes, meanings or companies. If the spec doesn't cover something, ask.
- Keep the code simple enough for Aarsh to explain in an interview. Prefer plain functions to clever ones. Comment the why, not the what.
- If a phase runs over its time, say so and suggest what to cut from the list in `BUILDPLAN.md`.
- Never create, edit, summarise or delete anything in `ai-chats/`. Those files must stay unedited.
- Do not write a video script or talking points. The company forbids it.

## Copy

- Plain English, sentence case, short. No exclamation marks, no emoji.
- Say "Valid format", never "Verified". We check the format, not whether the company exists.
- Errors name the part, what was found and what was expected.

## Design

- Read any images in `reference/` first and match FileSure's colours, type and spacing. If there are none, use the fallback tokens in `BUILDPLAN.md`.
- Do not copy FileSure's logo or claim this is an official page.
- The page is a working tool, not a landing page. The input is visible without scrolling. No hero, no feature cards, no gradients, no decorative icons.
- Numbers use a monospace font with tabular figures.
- Never rely on colour alone for a verdict: pair it with a word and an icon.
- Minimum: WCAG AA contrast, visible focus, full keyboard use, labelled inputs, 44px touch targets, input text at 16px or more so iPhones don't zoom, `prefers-reduced-motion` respected.
- No sideways page scrolling at 360px wide.
- Render user input as text only. Never use `dangerouslySetInnerHTML`.
