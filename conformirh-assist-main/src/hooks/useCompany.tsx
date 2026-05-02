import { useContext } from 'react';
import { CompanyContext } from '@/contexts/CompanyContext';

export function useCompany() {
  const ctx = useContext(CompanyContext);
  if (!ctx) {
    throw new Error('useCompany doit être utilisé à l’intérieur de CompanyProvider');
  }
  return ctx;
}
