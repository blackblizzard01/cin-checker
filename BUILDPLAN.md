# Build plan

Times are IST, tonight. Code freeze 10:50 pm. Aim to submit by 11:35 pm.

## Phase 0: Online first (9:20 to 9:30)

1. Scaffold Vite + React + TypeScript in this folder. Keep the existing `.md` files, `reference/` and `ai-chats/`.
2. Add Vitest, strict TypeScript and a `.gitignore`.
3. Replace the starter page with a plain "CIN checker" heading.
4. Commit and push.

**Done when:** Aarsh confirms the live Vercel link opens in a private window.

## Phase 1: The checker (9:30 to 9:55)

1. `codes.ts`: tables from `CIN_SPEC.md` sections 3 and 4.
2. Write the tests from sections 8 and 9 first.
3. `parse.ts` and `check.ts` until they pass.

Result for each row: line number, original text, cleaned number, kind (`CIN`, `LLPIN`, `unknown`), verdict, list of problems (part, message, optional suggested fix), decoded fields, duplicate-of line.

**Done when:** all tests pass and 10,000 lines check in under 200 ms.

## Phase 2: The page (9:55 to 10:30)

### Layout

Laptop: a slim header, then a one-line explanation and the input, then the results at full width. Phone: the same order in one column.

### Input

- Large labelled text box, with a placeholder showing one CIN and one LLPIN.
- Results update as the person types or pastes. No "Check" button. Debounce by about 150 ms.
- "Try an example" fills in a mixed list: listed, unlisted, foreign-owned, one LLPIN and two broken numbers.
- "Clear" appears only when there is text.
- Small line below: "Checked in your browser. Your list is not uploaded."

### Results

- Summary: "12 checked: 9 valid, 1 to check, 2 invalid". Each count also filters the list. Announce changes with `aria-live="polite"`.
- Laptop: a table with Number, Result, Company or LLP, Listed, State, Year, Type.
- Phone: one card per number. Not a squashed table.
- Broken rows show the exact problem directly under the number, always visible. Highlight the wrong characters inside the number itself.
- Suggested fixes have a button that corrects that line in the input.
- "Copy" and "Download CSV". In the CSV, prefix cells starting with `=`, `+`, `-` or `@` with an apostrophe so Excel doesn't run them.

### The signature detail

Selecting a row opens the number split into its six parts, each with its meaning underneath:

```
L        17110     MH            1973   PLC      019786
Listed   Industry  Maharashtra   Year   Public   Registration no.
```

This is the one memorable thing on the page. Spend the design effort here and keep everything else quiet. It must wrap cleanly on a phone.

### States

| State | Show |
|---|---|
| Empty | The six-part breakdown of a sample CIN, labelled as an example. It teaches the format with no instructions |
| Only blank lines | Same as empty |
| One number | Its breakdown, already open |
| All invalid | The normal list. If nothing resembles a CIN or LLPIN, add one line on what to paste |
| Over 100 rows | The first 100, then "Show 100 more". Summary and CSV cover all rows |
| Over 10,000 lines | Check the first 10,000 and say so clearly |
| Very long line | Shorten the display, keep the full text in a tooltip, never break the layout |
| Filter with no matches | "No invalid numbers in this list" |

Footer: "This checks the format. It does not confirm that a company exists or is active." Then: "Take-home project, not an official FileSure page."

### Fallback tokens (only if `reference/` is empty)

Background `#FFFFFF`, surface `#F6F7F9`, text `#14181F`, muted `#5A6472`, border `#DDE1E7`, accent `#1F4FD8`, valid `#14713D`, check `#8A5300`, invalid `#B3261E`. Font: Inter with system fallback; IBM Plex Mono for numbers. Type sizes 14, 16, 20 and 28. Spacing in steps of 4px. Corners 6px.

**Done when:** Aarsh has used it on a laptop and on his real phone and sent feedback.

## Phase 3: Aarsh's feedback (10:30 to 10:45)

Fix what he found, in his order. Then check 360px, 768px and 1440px widths, keyboard-only use, and every row in the States table.

## Phase 4: Finish (10:45 to 10:50)

1. Page title, description and a simple original favicon.
2. README: what it does, live link, how to run and test it, how "valid" is defined, known limits (section 3 of the spec), sources, and that it was built with AI.
3. Final tests and build. Commit and push.

**Then stop. No new features after 10:50.**

## If running late, cut in this order

1. Copy button
2. One-click fixes (keep the message)
3. Filters (keep the summary)
4. CSV download

Never cut: exact error messages, the phone layout, the empty state, tests.
