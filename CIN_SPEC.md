# CIN and LLPIN rules

The single source of truth for validation. If code and this file disagree, this file wins. If this file looks wrong, stop and ask Aarsh.

## 1. What "valid" means here

A CIN has **no check digit**. We can prove a number is badly formed. We cannot prove the company exists. The UI must say "Valid format", never "Verified", "Genuine" or "Active".

Three verdicts:

| Verdict | Meaning |
|---|---|
| `valid` | Every part follows the rules |
| `check` | Correct shape, but something is unusual. Say what |
| `invalid` | Breaks a rule. Say exactly which part and how |

An `invalid` row lists every problem found, not only the first. Still decode the parts that are readable.

## 2. CIN: 21 characters

Example: `L17110MH1973PLC019786` (Reliance Industries)

| Position | Part | Rule |
|---|---|---|
| 1 | Listing status | `L` listed, `U` unlisted |
| 2-6 | Industry code | 5 digits (NIC) |
| 7-8 | State / registrar code | 2 letters, section 3 |
| 9-12 | Year of incorporation | 4 digits |
| 13-15 | Company type | 3 letters, section 4 |
| 16-21 | Registration number | 6 digits |

Industry code: show the raw digits only. Do NOT translate them to an industry name. CINs were issued under different NIC editions (1998, 2004, 2008), and the same digits can mean different things in each. `00000` is allowed: the original circular uses it for diversified companies.

Year: later than the current year is `invalid`. Earlier than 1850 is `check`. Get the current year from the clock, not a constant.

## 3. State and registrar codes

Standard:

AN Andaman and Nicobar Islands, AP Andhra Pradesh, AR Arunachal Pradesh, AS Assam, BR Bihar, CH Chandigarh, CT Chhattisgarh, DN Dadra and Nagar Haveli, DD Daman and Diu, DL Delhi, GA Goa, GJ Gujarat, HR Haryana, HP Himachal Pradesh, JK Jammu and Kashmir, JH Jharkhand, KA Karnataka, KL Kerala, LD Lakshadweep, LH Ladakh, MP Madhya Pradesh, MH Maharashtra, MN Manipur, ML Meghalaya, MZ Mizoram, NL Nagaland, PY Puducherry, PB Punjab, RJ Rajasthan, SK Sikkim, TN Tamil Nadu, TR Tripura, UP Uttar Pradesh, WB West Bengal

Two codes, same state (both `valid`):

| State | Codes |
|---|---|
| Odisha | OR (older), OD (newer) |
| Uttarakhand | UR (older), UT (newer) |
| Telangana | TG, TS |

Registrar codes (`valid`; show the state, with the registrar as secondary text):

| Code | State | Registrar |
|---|---|---|
| PN | Maharashtra | Pune |
| TZ | Tamil Nadu | Coimbatore |
| DC | Delhi | Delhi-II |
| UW | Uttar Pradesh | Uttar Pradesh-II, Noida |
| MR | Maharashtra | Mumbai-II, Navi Mumbai |
| ME | Maharashtra | Nagpur |
| WR | West Bengal | Kolkata-II |

DC, UW, MR, ME and WR belong to registrar offices that opened on 16 February 2026. The offices are confirmed by a government press release. The two-letter codes come from ONE secondary source, and another site says the state code did not change. Accept them, and list this under "Known limits" in the README.

Lookalikes from GST and vehicle codes. Verdict `check`, never silently accepted:

| Typed | Message |
|---|---|
| CG | Chhattisgarh is normally CT in a CIN |
| UK | Uttarakhand is normally UR or UT in a CIN |
| LA | Ladakh is normally LH in a CIN |

Any other code is `invalid`: "XX is not a state code we recognise".

The code describes where the company was registered when this CIN was issued. A company that moves state gets a new CIN. Label the column "State".

## 4. Company type codes

| Code | Short label | Full meaning |
|---|---|---|
| PTC | Private | Private limited company |
| PLC | Public | Public limited company |
| OPC | One-person company | One Person Company |
| GOI | Central government | Company owned by the Government of India |
| SGC | State government | Company owned by a state government |
| NPL | Not-for-profit | Section 8 company (formerly Section 25) |
| FTC | Private, foreign-owned | Private company, subsidiary of a foreign company |
| FLC | Public, foreign-owned | Public company, subsidiary of a foreign company |
| GAP | Public, by guarantee | Public company limited by guarantee |
| GAT | Private, by guarantee | Private company limited by guarantee |
| ULL | Public, unlimited | Public company with unlimited liability |
| ULT | Private, unlimited | Private company with unlimited liability |

**Trap:** many websites say FLC means "Financial Lease Company", and that GAP/GAT mean "General Association". The original government circular introducing the CIN does not support this. It defines FLC as a public limited foreign company, the partner of FTC, and GAP/GAT as limited by guarantee. Follow this table.

Any other code is `invalid`.

## 5. Combination checks

- `L` with PTC, OPC, FTC, GAT or ULT: verdict `check`. "Marked as listed, but this is a private company type. Private companies do not normally list their shares."
- OPC with a year before 2013: **do not flag**. One Person Companies began with the Companies Act 2013, but an older private company can convert to an OPC and keep its original year.

## 6. LLPIN: 3 letters + 4 digits

Example: `AAA-1234`. Accept with or without the hyphen and display with it.

An LLPIN holds **no** state, year or type. Never guess them.

| Field | Show |
|---|---|
| Kind | LLP |
| Listed or unlisted | Not applicable |
| State | Not in an LLPIN |
| Year | Not in an LLPIN |
| Company type | Limited liability partnership |

**Trap:** some sites claim an LLPIN has a state code, a check letter or an `/LLP` suffix. Better sources contradict this.

## 7. Cleaning input

Silent and harmless:
- Trim; uppercase; remove zero-width and non-breaking spaces
- Remove spaces, hyphens, dots and slashes inside a number
- Remove wrapping quotes, and trailing commas or semicolons
- Remove list markers such as `1.`, `2)`, `-` and `•`, only when followed by a space
- Remove a leading `CIN:` or `LLPIN:` label
- Split on new lines, and on tabs, commas or semicolons, so a pasted spreadsheet row works
- Skip blank lines

Never silent: do not swap O/0 or I/1. Report the problem and offer the fix: "Position 16 is the letter O. Did you mean zero?" with a button that applies it. Offer the fix only if the corrected number is `valid` or `check`.

Numbering: number the results 1, 2, 3 in input order, one per number found. Blank lines are skipped and do not use up a number, so the last number always matches the "checked" count. A line holding several numbers gives each its own number. Filtering the list does not renumber it.

Duplicates: keep every row in input order and mark later ones "Same as number N", using that numbering.

Fixes: a fix button must correct that exact number in the input box, even when there are blank lines or several numbers on one line.

## 8. Error messages

Each names the part, what was found, and what was expected. Never just "Invalid CIN".

When the length is wrong, first try the loose pattern `^([A-Z])(\d*)([A-Z]{2})(\d*)([A-Z]{3})(\d*)$` to find which part is short or long. Fall back to a character count only if that fails.

| Input | Message |
|---|---|
| `L1711MH1973PLC019786` | Industry code has 4 digits. It needs 5. |
| `L17110MH1973PLC19786` | Registration number has 5 digits. It needs 6. A leading zero may be missing. |
| `X17110MH1973PLC019786` | Starts with X. A CIN starts with L (listed) or U (unlisted). |
| `L17110XX1973PLC019786` | XX is not a state code we recognise. |
| `L17110MH2093PLC019786` | Year 2093 is in the future. |
| `L17110MH1973ABC019786` | ABC is not a company type we recognise. |
| `L17110MH1973PLCO19786` | Position 16 is the letter O. Did you mean zero? |
| `AAA-123` | This looks like an LLPIN, but has 3 digits. It needs 4. |

Recognise other Indian IDs and say so (all `invalid`):

| Shape | Message |
|---|---|
| 5 letters, 4 digits, 1 letter | This looks like a PAN, not a CIN or LLPIN. |
| 15 characters: 2 digits, then a PAN, then 3 characters | This looks like a GSTIN, not a CIN or LLPIN. |
| 8 digits | This looks like a director's DIN, not a CIN or LLPIN. |
| F + 5 digits | This looks like an FCRN, the number for foreign companies. |

Anything else: "Not a CIN or LLPIN. A CIN has 21 characters; an LLPIN has 3 letters and 4 digits."

## 9. Test cases

Real numbers, all `valid`:

| Number | Expect |
|---|---|
| `L17110MH1973PLC019786` | Listed, Maharashtra, 1973, Public |
| `L85110KA1981PLC013115` | Listed, Karnataka, 1981, Public |
| `U15549PN1992FTC065522` | Unlisted, Maharashtra (Pune), 1992, Private foreign-owned |
| `U72200TN2004PTC053982` | Unlisted, Tamil Nadu, 2004, Private |

Made up for testing. Never present these as real companies:

| Number | Expect |
|---|---|
| `U62011UW2026PTC200001` | valid, Uttar Pradesh (Noida), 2026 |
| `U62011KA2019OPC123456` | valid, One-person company |
| `U62011KA2005OPC123456` | valid, no warning (section 5) |
| `U40100DL2012GOI123456` | valid, Central government |
| `L62011KA2019PTC123456` | check: listed private company |
| `U62011CG2019PTC123456` | check: CG |
| `AAA-1234`, `aaa1234` | valid LLPIN, same number, second marked duplicate |

Also test every row in section 8, empty input, only blank lines, 10,000 lines, a 5,000-character line, and `<script>alert(1)</script>`.

## Sources

- Original government circular on the CIN, with state and ownership codes: https://taxmanagementindia.com/visitor/detail_circular.asp?ID=11108
- 2026 state and registrar codes: https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html
- 2026 registrar offices, press release: https://www.pib.gov.in/PressReleasePage.aspx?PRID=2210213
- AP to TG change for Telangana: https://taxguru.in/?p=61316
- LLPIN holds no state or year: https://www.infyner.com/research/what-is-llpin
