// Lookup tables from CIN_SPEC.md sections 2, 3, 4 and 6. Change them there first.

export const LISTING: Record<string, string> = {
  L: 'Listed',
  U: 'Unlisted',
}

export interface StateInfo {
  name: string
  registrar?: string
}

export const STATES: Record<string, StateInfo> = {
  AN: { name: 'Andaman and Nicobar Islands' },
  AP: { name: 'Andhra Pradesh' },
  AR: { name: 'Arunachal Pradesh' },
  AS: { name: 'Assam' },
  BR: { name: 'Bihar' },
  CH: { name: 'Chandigarh' },
  CT: { name: 'Chhattisgarh' },
  DN: { name: 'Dadra and Nagar Haveli' },
  DD: { name: 'Daman and Diu' },
  DL: { name: 'Delhi' },
  GA: { name: 'Goa' },
  GJ: { name: 'Gujarat' },
  HR: { name: 'Haryana' },
  HP: { name: 'Himachal Pradesh' },
  JK: { name: 'Jammu and Kashmir' },
  JH: { name: 'Jharkhand' },
  KA: { name: 'Karnataka' },
  KL: { name: 'Kerala' },
  LD: { name: 'Lakshadweep' },
  LH: { name: 'Ladakh' },
  MP: { name: 'Madhya Pradesh' },
  MH: { name: 'Maharashtra' },
  MN: { name: 'Manipur' },
  ML: { name: 'Meghalaya' },
  MZ: { name: 'Mizoram' },
  NL: { name: 'Nagaland' },
  PY: { name: 'Puducherry' },
  PB: { name: 'Punjab' },
  RJ: { name: 'Rajasthan' },
  SK: { name: 'Sikkim' },
  TN: { name: 'Tamil Nadu' },
  TR: { name: 'Tripura' },
  UP: { name: 'Uttar Pradesh' },
  WB: { name: 'West Bengal' },

  // Two codes for one state: older and newer CINs use different ones.
  OR: { name: 'Odisha' },
  OD: { name: 'Odisha' },
  UR: { name: 'Uttarakhand' },
  UT: { name: 'Uttarakhand' },
  TG: { name: 'Telangana' },
  TS: { name: 'Telangana' },

  // Registrar codes. DC, UW, MR, ME and WR rest on one secondary source (see README, known limits).
  PN: { name: 'Maharashtra', registrar: 'Pune' },
  TZ: { name: 'Tamil Nadu', registrar: 'Coimbatore' },
  DC: { name: 'Delhi', registrar: 'Delhi-II' },
  UW: { name: 'Uttar Pradesh', registrar: 'Uttar Pradesh-II, Noida' },
  MR: { name: 'Maharashtra', registrar: 'Mumbai-II, Navi Mumbai' },
  ME: { name: 'Maharashtra', registrar: 'Nagpur' },
  WR: { name: 'West Bengal', registrar: 'Kolkata-II' },
}

// GST and vehicle codes people type by habit. Flagged, never silently accepted.
export const STATE_LOOKALIKES: Record<string, { name: string; message: string }> = {
  CG: { name: 'Chhattisgarh', message: 'Chhattisgarh is normally CT in a CIN.' },
  UK: { name: 'Uttarakhand', message: 'Uttarakhand is normally UR or UT in a CIN.' },
  LA: { name: 'Ladakh', message: 'Ladakh is normally LH in a CIN.' },
}

export interface CompanyType {
  short: string
  full: string
}

// FLC, GAP and GAT follow the original government circular, not the
// "Financial Lease Company" / "General Association" meanings found online.
export const COMPANY_TYPES: Record<string, CompanyType> = {
  PTC: { short: 'Private', full: 'Private limited company' },
  PLC: { short: 'Public', full: 'Public limited company' },
  OPC: { short: 'One-person company', full: 'One Person Company' },
  GOI: { short: 'Central government', full: 'Company owned by the Government of India' },
  SGC: { short: 'State government', full: 'Company owned by a state government' },
  NPL: { short: 'Not-for-profit', full: 'Section 8 company (formerly Section 25)' },
  FTC: { short: 'Private, foreign-owned', full: 'Private company, subsidiary of a foreign company' },
  FLC: { short: 'Public, foreign-owned', full: 'Public company, subsidiary of a foreign company' },
  GAP: { short: 'Public, by guarantee', full: 'Public company limited by guarantee' },
  GAT: { short: 'Private, by guarantee', full: 'Private company limited by guarantee' },
  ULL: { short: 'Public, unlimited', full: 'Public company with unlimited liability' },
  ULT: { short: 'Private, unlimited', full: 'Private company with unlimited liability' },
}

// Private types that should not normally carry the "L" (listed) prefix.
export const PRIVATE_TYPES = new Set(['PTC', 'OPC', 'FTC', 'GAT', 'ULT'])

// An LLPIN holds no state, year or type, so these are fixed text, never guesses.
export const LLPIN_FIELDS = {
  kind: 'LLP',
  listed: 'Not applicable',
  state: 'Not in an LLPIN',
  year: 'Not in an LLPIN',
  type: 'Limited liability partnership',
}
