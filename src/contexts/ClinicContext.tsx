import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api.ts';

export interface ClinicProfile {
  clinicName: string;
  subtitle: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  licenseNo: string;
  taxNo: string;
  footerNote: string;
  logoDataUrl: string;
}

const DEFAULT_PROFILE: ClinicProfile = {
  clinicName: 'Medical Diet Calculator Clinic',
  subtitle: 'Clinical Nutrition & Diet Therapy Center',
  phone: '',
  email: '',
  address: '',
  website: '',
  licenseNo: '',
  taxNo: '',
  footerNote: '',
  logoDataUrl: '',
};

interface ClinicContextValue {
  clinic: ClinicProfile;
  loading: boolean;
  refreshClinic: () => Promise<void>;
  setClinicLocal: (next: ClinicProfile) => void;
}

const ClinicContext = createContext<ClinicContextValue>({
  clinic: DEFAULT_PROFILE,
  loading: false,
  refreshClinic: async () => {},
  setClinicLocal: () => {},
});

export function ClinicProvider({ userId, fallbackName, children }: { userId: string | null; fallbackName?: string; children: React.ReactNode }) {
  const [clinic, setClinic] = useState<ClinicProfile>({
    ...DEFAULT_PROFILE,
    clinicName: fallbackName || DEFAULT_PROFILE.clinicName,
  });
  const [loading, setLoading] = useState(false);

  const refreshClinic = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await apiFetch<ClinicProfile>('/api/clinic-profile');
      setClinic({ ...DEFAULT_PROFILE, ...data });
    } catch {
      // keep fallback
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refreshClinic();
  }, [refreshClinic]);

  return (
    <ClinicContext.Provider value={{ clinic, loading, refreshClinic, setClinicLocal: setClinic }}>
      {children}
    </ClinicContext.Provider>
  );
}

export function useClinic() {
  return useContext(ClinicContext);
}
