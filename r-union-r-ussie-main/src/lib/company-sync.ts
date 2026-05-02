import type { CompanyProfile, FieldConfig, FieldSection } from "@/lib/generators/types";

type CompanyProfileKey = "companyName" | "address" | "phone" | "email" | "website";

export interface EffectiveCompanyInfo {
  companyName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
}

export const COMPANY_FIELD_TO_PROFILE: Record<string, CompanyProfileKey> = {
  companyName: "companyName",
  employerName: "companyName",
  companyAddress: "address",
  employerAddress: "address",
  companyPhone: "phone",
  employerPhone: "phone",
  companyEmail: "email",
  employerEmail: "email",
  companyWebsite: "website",
  employerWebsite: "website",
};

export const COMPANY_PROFILE_TO_FIELD_IDS: Record<CompanyProfileKey, string[]> = {
  companyName: ["companyName", "employerName"],
  address: ["companyAddress", "employerAddress"],
  phone: ["companyPhone", "employerPhone"],
  email: ["companyEmail", "employerEmail"],
  website: ["companyWebsite", "employerWebsite"],
};

export const COMPANY_SYNC_FIELD_IDS: ReadonlySet<string> = new Set(Object.keys(COMPANY_FIELD_TO_PROFILE));

export function stripCompanySyncFields(sections: FieldSection[]): FieldSection[] {
  return sections
    .map((section) => ({ ...section, fields: section.fields.filter((field) => !COMPANY_SYNC_FIELD_IDS.has(field.id)) }))
    .filter((section) => section.fields.length > 0);
}

const COMPANY_FIELD_GROUPS: Array<{ key: CompanyProfileKey; ids: string[]; field: FieldConfig }> = [
  {
    key: "companyName",
    ids: COMPANY_PROFILE_TO_FIELD_IDS.companyName,
    field: { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, colSpan: 2, placeholder: "Nom légal de l'entreprise", tooltip: "Nom légal de l'entreprise. Synchronisé avec l'en-tête et le pied de page." },
  },
  {
    key: "address",
    ids: COMPANY_PROFILE_TO_FIELD_IDS.address,
    field: { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", colSpan: 2, placeholder: "Adresse complète", tooltip: "Adresse de l'entreprise. Synchronisée avec l'en-tête et le pied de page." },
  },
  {
    key: "phone",
    ids: COMPANY_PROFILE_TO_FIELD_IDS.phone,
    field: { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Téléphone principal de l'entreprise. Synchronisé avec l'en-tête et le pied de page." },
  },
  {
    key: "email",
    ids: COMPANY_PROFILE_TO_FIELD_IDS.email,
    field: { id: "employerEmail", label: "Courriel de l'entreprise", type: "text", placeholder: "rh@entreprise.ca", tooltip: "Courriel principal de l'entreprise. Synchronisé avec l'en-tête et le pied de page." },
  },
  {
    key: "website",
    ids: COMPANY_PROFILE_TO_FIELD_IDS.website,
    field: { id: "companyWebsite", label: "Site web de l'entreprise", type: "text", placeholder: "https://www.entreprise.ca", tooltip: "Site web de l'entreprise. Synchronisé avec l'en-tête et le pied de page." },
  },
];

function cleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function firstValue(values: Record<string, any>, ids: string[]): string {
  for (const id of ids) {
    const value = cleanString(values[id]);
    if (value) return value;
  }
  return "";
}

export function getEffectiveCompanyInfo(values: Record<string, any>, profile: Partial<CompanyProfile>): EffectiveCompanyInfo {
  return {
    companyName: firstValue(values, COMPANY_PROFILE_TO_FIELD_IDS.companyName) || cleanString((profile as any).companyName),
    address: firstValue(values, COMPANY_PROFILE_TO_FIELD_IDS.address) || cleanString(profile.address),
    phone: firstValue(values, COMPANY_PROFILE_TO_FIELD_IDS.phone) || cleanString(profile.phone),
    email: firstValue(values, COMPANY_PROFILE_TO_FIELD_IDS.email) || cleanString(profile.email),
    website: firstValue(values, COMPANY_PROFILE_TO_FIELD_IDS.website) || cleanString(profile.website),
  };
}

export function getCompanyProfileUpdates(values: Record<string, any>, profile: Partial<CompanyProfile>): Partial<CompanyProfile> {
  const updates: Partial<CompanyProfile> = {};
  for (const [fieldId, profileKey] of Object.entries(COMPANY_FIELD_TO_PROFILE)) {
    const value = cleanString(values[fieldId]);
    if (value && value !== cleanString((profile as any)[profileKey])) {
      (updates as any)[profileKey] = value;
    }
  }
  return updates;
}

export function syncCompanyProfileIntoValues(
  values: Record<string, any>,
  profile: Partial<CompanyProfile>,
  allowedFieldIds?: Set<string>
): Record<string, any> {
  const next = { ...values };
  let changed = false;

  for (const [profileKey, fieldIds] of Object.entries(COMPANY_PROFILE_TO_FIELD_IDS) as Array<[CompanyProfileKey, string[]]>) {
    const value = cleanString((profile as any)[profileKey]);
    if (!value) continue;

    for (const fieldId of fieldIds) {
      if (allowedFieldIds && !allowedFieldIds.has(fieldId)) continue;
      if (next[fieldId] !== value) {
        next[fieldId] = value;
        changed = true;
      }
    }
  }

  return changed ? next : values;
}

export function withEffectiveCompanyFields(values: Record<string, any>, company: EffectiveCompanyInfo): Record<string, any> {
  return {
    ...values,
    companyName: company.companyName || values.companyName || values.employerName || "",
    employerName: values.employerName || company.companyName || values.companyName || "",
    employerAddress: company.address || values.employerAddress || values.companyAddress || "",
    employerPhone: company.phone || values.employerPhone || values.companyPhone || "",
    employerEmail: company.email || values.employerEmail || values.companyEmail || "",
    companyWebsite: company.website || values.companyWebsite || values.employerWebsite || "",
  };
}

export function withCompanySyncFields(sections: FieldSection[]): FieldSection[] {
  if (sections.length === 0) return sections;

  const existingIds = new Set(sections.flatMap((section) => section.fields.map((field) => field.id)));
  const missingFields = COMPANY_FIELD_GROUPS
    .filter((group) => !group.ids.some((id) => existingIds.has(id)))
    .map((group) => group.field);

  if (missingFields.length === 0) return sections;

  const [firstSection, ...rest] = sections;
  const insertionIndex = firstSection.fields.reduce((lastIndex, field, index) => (
    COMPANY_FIELD_TO_PROFILE[field.id] ? index + 1 : lastIndex
  ), 0);

  return [
    {
      ...firstSection,
      fields: [
        ...firstSection.fields.slice(0, insertionIndex),
        ...missingFields,
        ...firstSection.fields.slice(insertionIndex),
      ],
    },
    ...rest,
  ];
}