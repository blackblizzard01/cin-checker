# CIN checker

Paste Indian company numbers (CINs) and LLP numbers (LLPINs), one per line, and see what each one means. Each CIN is split into its six parts, mistakes are named exactly, and common typos such as the letter O in place of zero get a one-click fix.

**Live:** https://cin-checker-peach.vercel.app/

Built for chartered accountants, lawyers and business owners who handle lists of these numbers. A take-home project for FileSure, not an official FileSure page.

## What it does

- Checks as you type or paste, with no button. Up to 10,000 numbers at once.
- Splits each CIN into listing status, industry code, state, year, company type and registration number, with what each part means.
- Names the part that is wrong, what was found and what was expected, e.g. "Industry code has 4 digits. It needs 5."
- Spots O/0 and I/1 mix-ups and offers a fix that corrects that number in the box. "Copy fixed list" copies the whole list with every fix applied.
- Recognises PANs, GSTINs, DINs and FCRNs pasted by mistake and says so.
- Marks repeats ("Same as number 2"), filters by result, copies to the clipboard and downloads a CSV.
- Accepts a column pasted straight from Excel, numbered lists, `CIN:` labels, quotes and stray spaces.
- Runs entirely in the browser. The list is never uploaded.

## What "valid" means

A CIN has no check digit, so no tool can prove from the number alone that a company exists. This one checks the **format** only, and says "Valid format", never "Verified". There are three results:

| Result | Meaning |
|---|---|
| Valid format | Every part follows the rules |
| Check | Correct shape, but something is unusual, e.g. a listed private company or a GST state code (CG) instead of the CIN one (CT) |
| Invalid | Breaks a rule. Every problem is listed, and the readable parts are still shown |

The full rules, with sources, are in [`CIN_SPEC.md`](CIN_SPEC.md).

## Run it

Needs Node.js 22.12 or later.

```
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest, 70 tests
npm run build
```

On Windows, if PowerShell blocks `npm`, use `npm.cmd` instead.

## How it is built

Vite, React and TypeScript (strict), plain CSS, Vitest. No backend and no UI library.

- `src/lib/`: plain functions with no React, so the rules can be tested on their own.
  - `codes.ts`: the state, registrar and company type tables
  - `parse.ts`: cleans the pasted text and splits it into numbers
  - `check.ts`: validates each number and decodes its parts
  - `fields.ts`, `csv.ts`, `fixes.ts`: values for the table, the CSV and the fixed list
- `src/components/`: the page. No validation rules live here.

## Known limits

- **New registrar codes.** DC, UW, MR, ME and WR belong to registrar offices that opened on 16 February 2026. A government press release confirms the offices, but the two-letter codes come from one secondary source, and another site says the state code did not change. The checker accepts them.
- **Format only.** A well-formed number for a company that never existed still shows "Valid format". A wrong digit that keeps the right shape (19786 typed as 19768) cannot be caught.
- **Industry code is not translated.** CINs were issued under three NIC editions (1998, 2004, 2008), and the same five digits can mean different industries in each, so only the digits are shown.
- **State is the state at registration.** A company that later moved state gets a new CIN.
- **An LLPIN holds no state, year or type**, so none is shown or guessed.
- **10,000 numbers per check.** The page says so if a list is longer.
- Copying to the clipboard needs a browser that allows it. Download CSV always works.

## Accessibility

Verdicts pair colour with an icon and a word. Text meets WCAG AA contrast: FileSure's purple was darkened from #A85FC0 to #9A4DB3 so white text on it passes. Everything works by keyboard, touch targets are at least 44px, the input is 16px so iPhones don't zoom, and motion is turned off for people who ask for less.

## Sources

- Original government circular on the CIN, with state and ownership codes: https://taxmanagementindia.com/visitor/detail_circular.asp?ID=11108
- 2026 state and registrar codes: https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html
- 2026 registrar offices, press release: https://www.pib.gov.in/PressReleasePage.aspx?PRID=2210213
- AP to TG change for Telangana: https://taxguru.in/?p=61316
- LLPIN holds no state or year: https://www.infyner.com/research/what-is-llpin

## Built with AI

Written with Claude Code (Anthropic). I wrote the rules in `CIN_SPEC.md` and the plan in `BUILDPLAN.md`, then built it phase by phase, reviewing and testing each phase on a laptop and a phone. The unedited chats are in [`ai-chats/`](ai-chats/):

- [`claude-code-chat.txt`](ai-chats/claude-code-chat.txt): the Claude Code session that built the app
- [`claude-web-chat.md`](ai-chats/claude-web-chat.md): the claude.ai chat used alongside it. Share link: https://claude.ai/share/23e9f4cb-5ba3-4a99-ac0d-a75e8c99ced3
