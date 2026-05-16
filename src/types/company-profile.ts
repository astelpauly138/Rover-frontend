// ============================================================
// Company Profile — stored in localStorage as rover-iq-company
// ============================================================

export interface CompanyProfile {
  companyName   : string;
  tagline       : string;
  addressLine1  : string;
  addressLine2  : string;
  city          : string;
  country       : string;
  phone         : string;
  email         : string;
  website       : string;
  registrationNo: string;
  logoDataUrl   : string;   // base64 data URL
  primaryColor  : string;   // hex  e.g. "#1a3a6e"
  secondaryColor: string;   // hex  e.g. "#c7410a"
  useAutoColors : boolean;  // derive colors from logo
}

export const COMPANY_PROFILE_KEY = 'rover-iq-company';

export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  companyName   : '',
  tagline       : '',
  addressLine1  : '',
  addressLine2  : '',
  city          : '',
  country       : 'United Arab Emirates',
  phone         : '',
  email         : '',
  website       : '',
  registrationNo: '',
  logoDataUrl   : '',
  primaryColor  : '#1a3a6e',
  secondaryColor: '#c7410a',
  useAutoColors : false,
};

export function loadCompanyProfile(): CompanyProfile {
  try {
    const raw = localStorage.getItem(COMPANY_PROFILE_KEY);
    if (!raw) return { ...DEFAULT_COMPANY_PROFILE };
    return { ...DEFAULT_COMPANY_PROFILE, ...(JSON.parse(raw) as Partial<CompanyProfile>) };
  } catch {
    return { ...DEFAULT_COMPANY_PROFILE };
  }
}

export function saveCompanyProfile(profile: CompanyProfile): void {
  localStorage.setItem(COMPANY_PROFILE_KEY, JSON.stringify(profile));
}
