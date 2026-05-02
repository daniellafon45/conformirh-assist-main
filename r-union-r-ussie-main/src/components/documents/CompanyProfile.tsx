import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SECTORS } from "@/lib/generators/types";
import type { CompanyProfile as CompanyProfileType } from "@/lib/generators/types";
import { getActiveThresholds } from "@/lib/generators/thresholds";
import HeaderFooterEditor from "./HeaderFooterEditor";

interface CompanyProfileProps {
  value: CompanyProfileType;
  onChange: (profile: CompanyProfileType) => void;
  companyName?: string;
  logo?: string | null;
}

const STORAGE_KEY = "irh-company-profile-v2";
const LEGACY_STORAGE_KEY = "irh-company-profile";

// Sentinel demo values that must never persist as real data
const SENTINEL_VALUES = [
  "industriellerh.com",
  "https://industriellerh.com/",
  "https://industriellerh.com",
  "5805 Avenue de Darlington",
  "8199198683",
  "jamel-hien@industriellerh.com",
];

function sanitizeField(value: string | undefined | null): string {
  if (!value) return "";
  const v = String(value).trim();
  for (const s of SENTINEL_VALUES) {
    if (v.toLowerCase().includes(s.toLowerCase())) return "";
  }
  return value;
}

function sanitizeProfile(p: any): CompanyProfileType {
  return {
    companyName: sanitizeField(p?.companyName),
    employeeCount: p?.employeeCount || 0,
    annualPayroll: p?.annualPayroll || 0,
    sector: p?.sector || "",
    website: sanitizeField(p?.website),
    address: sanitizeField(p?.address),
    phone: sanitizeField(p?.phone),
    email: sanitizeField(p?.email),
    customHeader: p?.customHeader || "",
    customFooter: p?.customFooter || "",
  };
}

export function usePersistedProfile(): [CompanyProfileType, (p: CompanyProfileType) => void] {
  const [profile, setProfile] = useState<CompanyProfileType>(() => {
    try {
      // Purge legacy polluted storage
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return sanitizeProfile(JSON.parse(saved));
      // Migrate from legacy with sanitization
      if (legacy) return sanitizeProfile(JSON.parse(legacy));
    } catch {}
    return { companyName: "", employeeCount: 0, annualPayroll: 0, sector: "", website: "", address: "", phone: "", email: "", customHeader: "", customFooter: "" };
  });

  const update = (p: CompanyProfileType) => {
    const clean = sanitizeProfile(p);
    setProfile(clean);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  };

  return [profile, update];
}

const CompanyProfile = ({ value, onChange, companyName, logo }: CompanyProfileProps) => {
  const thresholds = getActiveThresholds(value);
  const hasActiveThresholds = thresholds.length > 0;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <Label htmlFor="companyNameProfile" className="text-foreground font-medium text-sm">
            Nom de l'entreprise
          </Label>
          <Input
            id="companyNameProfile"
            type="text"
            value={value.companyName || companyName || ""}
            onChange={(e) => onChange({ ...value, companyName: e.target.value })}
            placeholder="Nom légal de l'entreprise"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="employeeCount" className="text-foreground font-medium text-sm">
            Nombre d'employés actuel
          </Label>
          <Input
            id="employeeCount"
            type="number"
            min={0}
            value={value.employeeCount || ""}
            onChange={(e) => onChange({ ...value, employeeCount: parseInt(e.target.value) || 0 })}
            placeholder="Ex: 35"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="annualPayroll" className="text-foreground font-medium text-sm">
            Masse salariale annuelle ($)
          </Label>
          <Input
            id="annualPayroll"
            type="number"
            min={0}
            value={value.annualPayroll || ""}
            onChange={(e) => onChange({ ...value, annualPayroll: parseInt(e.target.value) || 0 })}
            placeholder="Ex: 1 500 000"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="sector" className="text-foreground font-medium text-sm">
            Secteur d'activité
          </Label>
          <select
            id="sector"
            value={value.sector}
            onChange={(e) => onChange({ ...value, sector: e.target.value })}
            className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <option value="">Sélectionner un secteur</option>
            {SECTORS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="website" className="text-foreground font-medium text-sm">
            Site web de l'entreprise
          </Label>
          <Input
            id="website"
            type="url"
            value={value.website || ""}
            onChange={(e) => onChange({ ...value, website: e.target.value })}
            placeholder="Ex: https://www.monentreprise.ca"
            className="mt-1"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="address" className="text-foreground font-medium text-sm">
            Adresse de l'entreprise
          </Label>
          <Input
            id="address"
            type="text"
            value={value.address || ""}
            onChange={(e) => onChange({ ...value, address: e.target.value })}
            placeholder="Ex: 123, rue Principale, Montréal (QC) H2X 1A1"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="phone" className="text-foreground font-medium text-sm">
            Téléphone
          </Label>
          <Input
            id="phone"
            type="tel"
            value={value.phone || ""}
            onChange={(e) => onChange({ ...value, phone: e.target.value })}
            placeholder="Ex: 514-555-1234"
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="email" className="text-foreground font-medium text-sm">
            Courriel de l'entreprise
          </Label>
          <Input
            id="email"
            type="email"
            value={value.email || ""}
            onChange={(e) => onChange({ ...value, email: e.target.value })}
            placeholder="Ex: info@monentreprise.ca"
            className="mt-1"
          />
        </div>
      </div>

      {/* En-tête personnalisé */}
      <HeaderFooterEditor
        mode="header"
        value={value.customHeader || ""}
        onChange={(html) => onChange({ ...value, customHeader: html })}
        logo={logo}
        companyName={companyName}
        companyAddress={value.address}
        companyPhone={value.phone}
        companyEmail={value.email}
        companyWebsite={value.website}
      />

      {/* Pied de page personnalisé */}
      <HeaderFooterEditor
        mode="footer"
        value={value.customFooter || ""}
        onChange={(html) => onChange({ ...value, customFooter: html })}
        logo={logo}
        companyName={companyName}
        companyAddress={value.address}
        companyPhone={value.phone}
        companyEmail={value.email}
        companyWebsite={value.website}
      />

      {hasActiveThresholds && (
        <div className="rounded-md border border-primary/20 bg-primary/5 p-3">
          <p className="text-sm font-medium text-primary mb-2">
            En fonction de votre profil, des obligations légales supplémentaires s'appliquent à votre entreprise. Les champs correspondants ont été ajoutés au formulaire.
          </p>
          <ul className="space-y-1">
            {thresholds.map((t) => (
              <li key={t.id} className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{t.label}</span> — {t.description}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CompanyProfile;
