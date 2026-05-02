import type { CompanyProfile } from "./types";

export interface ThresholdInfo {
  id: string;
  label: string;
  description: string;
  active: boolean;
}

export function getActiveThresholds(profile: CompanyProfile): ThresholdInfo[] {
  const thresholds: ThresholdInfo[] = [];
  const emp = profile.employeeCount || 0;
  const payroll = profile.annualPayroll || 0;

  if (emp >= 1) {
    thresholds.push({
      id: "harassment",
      label: "Politique anti-harcèlement obligatoire",
      description: "LNT art. 81.19, Loi 42 (2024)",
      active: true,
    });
    thresholds.push({
      id: "sst_plan",
      label: emp >= 20 ? "Programme de prévention SST complet" : "Plan d'action SST",
      description: "Loi 27 (oct. 2025)",
      active: true,
    });
    if (emp < 20) {
      thresholds.push({
        id: "sst_liaison",
        label: "Agent de liaison SST à désigner",
        description: "Obligatoire pour < 20 employés",
        active: true,
      });
    }
  }

  if (emp >= 10) {
    thresholds.push({
      id: "equity",
      label: "Exercice d'équité salariale",
      description: "Loi sur l'équité salariale (CNESST)",
      active: true,
    });
    thresholds.push({
      id: "rver",
      label: "Régime Volontaire d'Épargne-Retraite (RVER)",
      description: "Loi sur les RVER",
      active: true,
    });
  }

  if (emp >= 20) {
    thresholds.push({
      id: "sst_committee",
      label: "Comité SST paritaire obligatoire",
      description: "Loi 27 / LSST",
      active: true,
    });
  }

  if (emp >= 25) {
    thresholds.push({
      id: "oqlf",
      label: "Inscription à l'OQLF obligatoire",
      description: "Charte de la langue française (seuil 25 emp. depuis juin 2025)",
      active: true,
    });
  }

  if (payroll > 2000000) {
    thresholds.push({
      id: "loi90",
      label: "Loi du 1% — Formation obligatoire",
      description: `Investissement minimum : ${(payroll * 0.01).toLocaleString("fr-CA", { style: "currency", currency: "CAD" })}`,
      active: true,
    });
  }

  return thresholds;
}

export function hasThreshold(profile: CompanyProfile, id: string): boolean {
  return getActiveThresholds(profile).some((t) => t.id === id);
}

// Condition helpers for field configs
export const cond = {
  any: () => true,
  emp1: (p: CompanyProfile) => (p.employeeCount || 0) >= 1,
  emp10: (p: CompanyProfile) => (p.employeeCount || 0) >= 10,
  emp20: (p: CompanyProfile) => (p.employeeCount || 0) >= 20,
  emp25: (p: CompanyProfile) => (p.employeeCount || 0) >= 25,
  emp50: (p: CompanyProfile) => (p.employeeCount || 0) >= 50,
  empLt20: (p: CompanyProfile) => (p.employeeCount || 0) >= 1 && (p.employeeCount || 0) < 20,
  payroll2M: (p: CompanyProfile) => (p.annualPayroll || 0) > 2000000,
};
