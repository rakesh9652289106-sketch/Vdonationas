export type LeaderboardRegion = 'INDIA' | 'OTHER';

export interface LeaderboardEntry {
  id: string;
  username: string;
  region: LeaderboardRegion;
  country: string;
  state?: string;
  month: string; // YYYY-MM
  amount: number; // INR equivalent for fair ranking
  sevasCount: number;
  badge?: string;
}

export interface LeaderboardMonthOption {
  value: string;
  label: string;
}

export const LEADERBOARD_MONTHS: LeaderboardMonthOption[] = [
  { value: '2026-12', label: 'December 2026' },
  { value: '2026-11', label: 'November 2026' },
  { value: '2026-10', label: 'October 2026' },
];

export const LEADERBOARD_DATA: LeaderboardEntry[] = [
  // ===================== DECEMBER 2026 — INDIA =====================
  { id: 'in-12-01', username: 'sri_venkata_rao', region: 'INDIA', country: 'India', state: 'Andhra Pradesh', month: '2026-12', amount: 151000, sevasCount: 14, badge: 'Mahadana Patron' },
  { id: 'in-12-02', username: 'padmavathi_devi', region: 'INDIA', country: 'India', state: 'Telangana', month: '2026-12', amount: 125000, sevasCount: 11, badge: 'Mahadana Patron' },
  { id: 'in-12-03', username: 'lakshmi_narayana', region: 'INDIA', country: 'India', state: 'Karnataka', month: '2026-12', amount: 108000, sevasCount: 9, badge: 'Mahadana Patron' },
  { id: 'in-12-04', username: 'vasavi_bhakta_ap', region: 'INDIA', country: 'India', state: 'Andhra Pradesh', month: '2026-12', amount: 85500, sevasCount: 8, badge: 'Diamond Patron' },
  { id: 'in-12-05', username: 'subramanyam_k', region: 'INDIA', country: 'India', state: 'Tamil Nadu', month: '2026-12', amount: 72000, sevasCount: 7, badge: 'Diamond Patron' },
  { id: 'in-12-06', username: 'anuradha_hyd', region: 'INDIA', country: 'India', state: 'Telangana', month: '2026-12', amount: 64000, sevasCount: 6, badge: 'Diamond Patron' },
  { id: 'in-12-07', username: 'kiran_shetty', region: 'INDIA', country: 'India', state: 'Maharashtra', month: '2026-12', amount: 54000, sevasCount: 5, badge: 'Diamond Patron' },
  { id: 'in-12-08', username: 'radha_krishna_ap', region: 'INDIA', country: 'India', state: 'Andhra Pradesh', month: '2026-12', amount: 46500, sevasCount: 6, badge: 'Gold Patron' },
  { id: 'in-12-09', username: 'deepak_gupta', region: 'INDIA', country: 'India', state: 'Gujarat', month: '2026-12', amount: 39000, sevasCount: 4, badge: 'Gold Patron' },
  { id: 'in-12-10', username: 'srivalli_blr', region: 'INDIA', country: 'India', state: 'Karnataka', month: '2026-12', amount: 35000, sevasCount: 5, badge: 'Gold Patron' },
  { id: 'in-12-11', username: 'arjun_nair', region: 'INDIA', country: 'India', state: 'Kerala', month: '2026-12', amount: 28500, sevasCount: 4, badge: 'Gold Patron' },
  { id: 'in-12-12', username: 'meera_agarwal', region: 'INDIA', country: 'India', state: 'Rajasthan', month: '2026-12', amount: 25000, sevasCount: 3, badge: 'Gold Patron' },
  { id: 'in-12-13', username: 'prakash_mishra', region: 'INDIA', country: 'India', state: 'Uttar Pradesh', month: '2026-12', amount: 22000, sevasCount: 3, badge: 'Gold Patron' },
  { id: 'in-12-14', username: 'sanjay_chatterjee', region: 'INDIA', country: 'India', state: 'West Bengal', month: '2026-12', amount: 18500, sevasCount: 2, badge: 'Gold Patron' },
  { id: 'in-12-15', username: 'kavitha_chennai', region: 'INDIA', country: 'India', state: 'Tamil Nadu', month: '2026-12', amount: 16000, sevasCount: 3, badge: 'Gold Patron' },
  { id: 'in-12-16', username: 'harish_pune', region: 'INDIA', country: 'India', state: 'Maharashtra', month: '2026-12', amount: 14500, sevasCount: 2, badge: 'Gold Patron' },
  { id: 'in-12-17', username: 'bhavani_vja', region: 'INDIA', country: 'India', state: 'Andhra Pradesh', month: '2026-12', amount: 12000, sevasCount: 2, badge: 'Gold Patron' },
  { id: 'in-12-18', username: 'nitin_patnaik', region: 'INDIA', country: 'India', state: 'Odisha', month: '2026-12', amount: 11000, sevasCount: 2, badge: 'Gold Patron' },

  // ===================== DECEMBER 2026 — OTHER COUNTRIES =====================
  { id: 'oc-12-01', username: 'ramesh_usa', region: 'OTHER', country: 'United States', month: '2026-12', amount: 210000, sevasCount: 12, badge: 'Mahadana Patron' },
  { id: 'oc-12-02', username: 'gayathri_sg', region: 'OTHER', country: 'Singapore', month: '2026-12', amount: 165000, sevasCount: 9, badge: 'Mahadana Patron' },
  { id: 'oc-12-03', username: 'suresh_london', region: 'OTHER', country: 'United Kingdom', month: '2026-12', amount: 132000, sevasCount: 7, badge: 'Mahadana Patron' },
  { id: 'oc-12-04', username: 'anitha_sydney', region: 'OTHER', country: 'Australia', month: '2026-12', amount: 96000, sevasCount: 6, badge: 'Diamond Patron' },
  { id: 'oc-12-05', username: 'karthik_dubai', region: 'OTHER', country: 'United Arab Emirates', month: '2026-12', amount: 81000, sevasCount: 5, badge: 'Diamond Patron' },
  { id: 'oc-12-06', username: 'mohan_toronto', region: 'OTHER', country: 'Canada', month: '2026-12', amount: 68500, sevasCount: 5, badge: 'Diamond Patron' },
  { id: 'oc-12-07', username: 'divya_malaysia', region: 'OTHER', country: 'Malaysia', month: '2026-12', amount: 44000, sevasCount: 4, badge: 'Gold Patron' },
  { id: 'oc-12-08', username: 'vijay_munich', region: 'OTHER', country: 'Germany', month: '2026-12', amount: 31000, sevasCount: 3, badge: 'Gold Patron' },

  // ===================== NOVEMBER 2026 — INDIA =====================
  { id: 'in-11-01', username: 'padmavathi_devi', region: 'INDIA', country: 'India', state: 'Telangana', month: '2026-11', amount: 142000, sevasCount: 13, badge: 'Mahadana Patron' },
  { id: 'in-11-02', username: 'sri_venkata_rao', region: 'INDIA', country: 'India', state: 'Andhra Pradesh', month: '2026-11', amount: 118000, sevasCount: 10, badge: 'Mahadana Patron' },
  { id: 'in-11-03', username: 'subramanyam_k', region: 'INDIA', country: 'India', state: 'Tamil Nadu', month: '2026-11', amount: 92000, sevasCount: 8, badge: 'Diamond Patron' },
  { id: 'in-11-04', username: 'srivalli_blr', region: 'INDIA', country: 'India', state: 'Karnataka', month: '2026-11', amount: 61000, sevasCount: 7, badge: 'Diamond Patron' },
  { id: 'in-11-05', username: 'kiran_shetty', region: 'INDIA', country: 'India', state: 'Maharashtra', month: '2026-11', amount: 48000, sevasCount: 5, badge: 'Gold Patron' },
  { id: 'in-11-06', username: 'radha_krishna_ap', region: 'INDIA', country: 'India', state: 'Andhra Pradesh', month: '2026-11', amount: 33500, sevasCount: 4, badge: 'Gold Patron' },
  { id: 'in-11-07', username: 'deepak_gupta', region: 'INDIA', country: 'India', state: 'Gujarat', month: '2026-11', amount: 26000, sevasCount: 3, badge: 'Gold Patron' },

  // ===================== NOVEMBER 2026 — OTHER COUNTRIES =====================
  { id: 'oc-11-01', username: 'gayathri_sg', region: 'OTHER', country: 'Singapore', month: '2026-11', amount: 178000, sevasCount: 10, badge: 'Mahadana Patron' },
  { id: 'oc-11-02', username: 'ramesh_usa', region: 'OTHER', country: 'United States', month: '2026-11', amount: 154000, sevasCount: 8, badge: 'Mahadana Patron' },
  { id: 'oc-11-03', username: 'karthik_dubai', region: 'OTHER', country: 'United Arab Emirates', month: '2026-11', amount: 98000, sevasCount: 6, badge: 'Diamond Patron' },
  { id: 'oc-11-04', username: 'anitha_sydney', region: 'OTHER', country: 'Australia', month: '2026-11', amount: 72000, sevasCount: 5, badge: 'Diamond Patron' },
  { id: 'oc-11-05', username: 'suresh_london', region: 'OTHER', country: 'United Kingdom', month: '2026-11', amount: 55000, sevasCount: 4, badge: 'Diamond Patron' },

  // ===================== OCTOBER 2026 — INDIA =====================
  { id: 'in-10-01', username: 'lakshmi_narayana', region: 'INDIA', country: 'India', state: 'Karnataka', month: '2026-10', amount: 162000, sevasCount: 15, badge: 'Mahadana Patron' },
  { id: 'in-10-02', username: 'vasavi_bhakta_ap', region: 'INDIA', country: 'India', state: 'Andhra Pradesh', month: '2026-10', amount: 129000, sevasCount: 11, badge: 'Mahadana Patron' },
  { id: 'in-10-03', username: 'anuradha_hyd', region: 'INDIA', country: 'India', state: 'Telangana', month: '2026-10', amount: 88000, sevasCount: 8, badge: 'Diamond Patron' },
  { id: 'in-10-04', username: 'meera_agarwal', region: 'INDIA', country: 'India', state: 'Rajasthan', month: '2026-10', amount: 51000, sevasCount: 6, badge: 'Diamond Patron' },
  { id: 'in-10-05', username: 'kavitha_chennai', region: 'INDIA', country: 'India', state: 'Tamil Nadu', month: '2026-10', amount: 39000, sevasCount: 4, badge: 'Gold Patron' },

  // ===================== OCTOBER 2026 — OTHER COUNTRIES =====================
  { id: 'oc-10-01', username: 'suresh_london', region: 'OTHER', country: 'United Kingdom', month: '2026-10', amount: 145000, sevasCount: 8, badge: 'Mahadana Patron' },
  { id: 'oc-10-02', username: 'mohan_toronto', region: 'OTHER', country: 'Canada', month: '2026-10', amount: 112000, sevasCount: 7, badge: 'Mahadana Patron' },
  { id: 'oc-10-03', username: 'ramesh_usa', region: 'OTHER', country: 'United States', month: '2026-10', amount: 94000, sevasCount: 6, badge: 'Diamond Patron' },
  { id: 'oc-10-04', username: 'divya_malaysia', region: 'OTHER', country: 'Malaysia', month: '2026-10', amount: 62000, sevasCount: 5, badge: 'Diamond Patron' },
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
