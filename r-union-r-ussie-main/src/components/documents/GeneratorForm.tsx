import { useState, useCallback, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, X, Upload, Loader2, Paperclip, FileIcon } from "lucide-react";
import type { FieldSection, FieldConfig, CompanyProfile } from "@/lib/generators/types";
import KnowledgeBase, { type KnowledgeBaseData } from "@/components/documents/KnowledgeBase";
import FieldTooltip from "@/components/ui/field-tooltip";
import { toast } from "@/hooks/use-toast";

export interface AttachmentFile {
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

interface GeneratorFormProps {
  sections: FieldSection[];
  profile: CompanyProfile;
  values: Record<string, any>;
  onChange: (values: Record<string, any>) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  logo: string | null;
  onLogoChange: (logo: string | null) => void;
  companyName?: string;
  documentTitle: string;
  documentType: string;
  attachments?: AttachmentFile[];
  onAttachmentsChange?: (files: AttachmentFile[]) => void;
  knowledgeBase: KnowledgeBaseData;
  onKnowledgeBaseChange: (data: KnowledgeBaseData) => void;
}

const RatingCriteria = ({ value, onChange }: { value: any[]; onChange: (v: any[]) => void }) => {
  const defaults = [
    { name: "Qualité du travail", rating: 0 },
    { name: "Initiative", rating: 0 },
    { name: "Travail d'équipe", rating: 0 },
    { name: "Respect des délais", rating: 0 },
    { name: "Communication", rating: 0 },
  ];
  const criteria = value?.length ? value : defaults;

  const update = (idx: number, field: string, val: any) => {
    const next = [...criteria];
    next[idx] = { ...next[idx], [field]: val };
    onChange(next);
  };

  const add = () => onChange([...criteria, { name: "", rating: 0 }]);
  const remove = (idx: number) => onChange(criteria.filter((_, i) => i !== idx));

  return (
    <div className="space-y-2">
      {criteria.map((c, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            value={c.name}
            onChange={(e) => update(i, "name", e.target.value)}
            placeholder="Critère"
            className="flex-1"
          />
          <select
            value={c.rating}
            onChange={(e) => update(i, "rating", parseInt(e.target.value))}
            className="h-10 rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value={0}>—</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n}/5</option>
            ))}
          </select>
          {criteria.length > 1 && (
            <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)} className="shrink-0 h-8 w-8">
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter un critère
      </Button>
    </div>
  );
};

const RiskList = ({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) => {
  const defaults = ["Physiques", "Chimiques", "Ergonomiques", "Psychosociaux (RPS)"];
  const risks = value?.length ? value : defaults;

  return (
    <div className="space-y-1.5">
      {risks.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            value={r}
            onChange={(e) => {
              const next = [...risks];
              next[i] = e.target.value;
              onChange(next);
            }}
            placeholder="Type de risque"
          />
          {risks.length > 1 && (
            <Button type="button" variant="ghost" size="icon" onClick={() => onChange(risks.filter((_, idx) => idx !== i))} className="shrink-0 h-8 w-8">
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...risks, ""])}>
        <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter
      </Button>
    </div>
  );
};

const TrainingList = ({ value, onChange }: { value: any[]; onChange: (v: any[]) => void }) => {
  const trainings = value?.length ? value : [{ title: "", employees: "", duration: "", cost: "", provider: "" }];

  const update = (idx: number, field: string, val: string) => {
    const next = [...trainings];
    next[idx] = { ...next[idx], [field]: val };
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {trainings.map((t, i) => (
        <div key={i} className="border rounded-md p-3 space-y-2 bg-muted/20">
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium text-muted-foreground">Formation {i + 1}</span>
            {trainings.length > 1 && (
              <Button type="button" variant="ghost" size="icon" onClick={() => onChange(trainings.filter((_, idx) => idx !== i))} className="h-6 w-6">
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
          <Input value={t.title} onChange={(e) => update(i, "title", e.target.value)} placeholder="Titre de la formation" />
          <div className="grid grid-cols-2 gap-2">
            <Input value={t.employees} onChange={(e) => update(i, "employees", e.target.value)} placeholder="Employés visés" />
            <Input value={t.duration} onChange={(e) => update(i, "duration", e.target.value)} placeholder="Durée" />
            <Input value={t.cost} onChange={(e) => update(i, "cost", e.target.value)} placeholder="Coût ($)" />
            <Input value={t.provider} onChange={(e) => update(i, "provider", e.target.value)} placeholder="Organisme formateur" />
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...trainings, { title: "", employees: "", duration: "", cost: "", provider: "" }])}>
        <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter une formation
      </Button>
    </div>
  );
};

const GeneratorForm = ({
  sections,
  profile,
  values,
  onChange,
  onGenerate,
  isGenerating,
  logo,
  onLogoChange,
  documentTitle,
  documentType,
  attachments = [],
  onAttachmentsChange,
  knowledgeBase,
  onKnowledgeBaseChange,
}: GeneratorFormProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachInputRef = useRef<HTMLInputElement>(null);

  const updateField = (id: string, val: any) => {
    onChange({ ...values, [id]: val });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onLogoChange(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const renderLabel = (field: FieldConfig, htmlFor?: string) => (
    <Label htmlFor={htmlFor} className="block text-foreground font-medium text-sm leading-tight sm:min-h-[3.25rem]">
      <span className="inline-flex items-center gap-0">
        {field.label}
        {field.tooltip && <FieldTooltip text={field.tooltip} />}
      </span>
    </Label>
  );

  const renderField = (field: FieldConfig) => {
    if (field.condition && !field.condition(profile)) return null;

    const val = values[field.id] ?? "";

    switch (field.type) {
      case "textarea":
        return (
          <div key={field.id} className={field.colSpan === 2 ? "sm:col-span-2" : ""}>
            {renderLabel(field, field.id)}
            <Textarea
              id={field.id}
              value={val}
              onChange={(e) => updateField(field.id, e.target.value)}
              placeholder={field.placeholder}
              required={field.required}
              className="mt-1 min-h-[70px]"
            />
            {field.helperText && <p className="text-xs text-muted-foreground mt-1">{field.helperText}</p>}
          </div>
        );

      case "select":
        return (
          <div key={field.id} className={field.colSpan === 2 ? "sm:col-span-2" : ""}>
            {renderLabel(field, field.id)}
            <select
              id={field.id}
              value={val}
              onChange={(e) => updateField(field.id, e.target.value)}
              required={field.required}
              className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Sélectionner...</option>
              {field.options?.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {field.helperText && <p className="text-xs text-muted-foreground mt-1">{field.helperText}</p>}
          </div>
        );

      case "checkbox":
        return (
          <div key={field.id} className={`flex items-center gap-2 ${field.colSpan === 2 ? "sm:col-span-2" : ""}`}>
            <Checkbox
              id={field.id}
              checked={!!val}
              onCheckedChange={(checked) => updateField(field.id, !!checked)}
            />
            <Label htmlFor={field.id} className="text-sm font-medium cursor-pointer">{field.label}{field.tooltip && <FieldTooltip text={field.tooltip} />}</Label>
            {field.helperText && <span className="text-xs text-muted-foreground">({field.helperText})</span>}
          </div>
        );

      case "rating-criteria":
        return (
          <div key={field.id} className="sm:col-span-2">
            <Label className="text-foreground font-medium text-sm">{field.label}{field.tooltip && <FieldTooltip text={field.tooltip} />}</Label>
            <div className="mt-1">
              <RatingCriteria value={val || []} onChange={(v) => updateField(field.id, v)} />
            </div>
          </div>
        );

      case "risk-list":
        return (
          <div key={field.id} className="sm:col-span-2">
            <Label className="text-foreground font-medium text-sm">{field.label}{field.tooltip && <FieldTooltip text={field.tooltip} />}</Label>
            <div className="mt-1">
              <RiskList value={val || []} onChange={(v) => updateField(field.id, v)} />
            </div>
          </div>
        );

      case "training-list":
        return (
          <div key={field.id} className="sm:col-span-2">
            <Label className="text-foreground font-medium text-sm">{field.label}{field.tooltip && <FieldTooltip text={field.tooltip} />}</Label>
            <div className="mt-1">
              <TrainingList value={val || []} onChange={(v) => updateField(field.id, v)} />
            </div>
          </div>
        );

      default: {
        const isDateLike = field.type === "date" || field.type === "time";
        const minAttr = isDateLike && field.endAfter ? values[field.endAfter] || undefined : field.min as any;
        const maxAttr = isDateLike && field.startBefore ? values[field.startBefore] || undefined : field.max as any;
        return (
          <div key={field.id} className={field.colSpan === 2 ? "sm:col-span-2" : ""}>
            {renderLabel(field, field.id)}
            <Input
              id={field.id}
              type={field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "time" ? "time" : "text"}
              value={val}
              onChange={(e) => updateField(field.id, field.type === "number" ? (e.target.value ? Number(e.target.value) : "") : e.target.value)}
              placeholder={field.placeholder}
              required={field.required}
              min={minAttr}
              max={maxAttr}
              className="mt-1"
            />
            {field.helperText && <p className="text-xs text-muted-foreground mt-1">{field.helperText}</p>}
          </div>
        );
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Validation : toute paire date/heure début → fin doit être cohérente.
    for (const section of sections) {
      for (const field of section.fields) {
        if ((field.type !== "date" && field.type !== "time") || !field.endAfter) continue;
        const startVal = values[field.endAfter];
        const endVal = values[field.id];
        if (!startVal || !endVal) continue;
        const isInvalid =
          field.type === "time"
            ? String(endVal) < String(startVal)
            : new Date(endVal) < new Date(startVal);
        if (isInvalid) {
          const startLabel = section.fields.find((f) => f.id === field.endAfter)?.label || "Début";
          const kind = field.type === "time" ? "Heures incohérentes" : "Dates incohérentes";
          toast({
            variant: "destructive",
            title: kind,
            description: `« ${field.label} » doit être postérieure ou égale à « ${startLabel} ».`,
          });
          return;
        }
      }
    }
    onGenerate();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Logo */}
      <div>
        <Label className="text-foreground font-medium text-sm">Logo de l'entreprise (optionnel)</Label>
        <div className="mt-1 flex items-center gap-3">
          {logo ? (
            <div className="relative">
              <img src={logo} alt="Logo" className="h-12 w-auto max-w-[160px] object-contain rounded border p-1" />
              <Button type="button" variant="ghost" size="icon" onClick={() => { onLogoChange(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90">
                <X className="h-3 w-3" />
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-3.5 w-3.5 mr-1" /> Ajouter un logo
            </Button>
          )}
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
        </div>
      </div>

      {/* Dynamic sections */}
      {sections.map((section) => {
        const visibleFields = section.fields.filter((f) => !f.condition || f.condition(profile));
        if (visibleFields.length === 0) return null;

        return (
          <div key={section.title}>
            <h3 className="text-sm font-semibold text-foreground mb-3 pb-1 border-b">{section.title}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 items-start">
              {section.fields.map(renderField)}
            </div>
          </div>
        );
      })}

      {/* Attachments */}
      {onAttachmentsChange && (
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3 pb-1 border-b">Pièces jointes (optionnel)</h3>
          <p className="text-xs text-muted-foreground mb-2">
            Joignez des documents pertinents. L'IA les placera intelligemment dans le document généré.
          </p>
          {attachments.length > 0 && (
            <div className="space-y-1.5 mb-3">
              {attachments.map((file, i) => (
                <div key={i} className="flex items-center gap-2 rounded-md border bg-muted/20 px-3 py-2">
                  <FileIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-xs text-foreground truncate flex-1">{file.name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">{(file.size / 1024).toFixed(0)} Ko</span>
                  <Button type="button" variant="ghost" size="icon" className="h-5 w-5 shrink-0"
                    onClick={() => onAttachmentsChange(attachments.filter((_, idx) => idx !== i))}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <Button type="button" variant="outline" size="sm" onClick={() => attachInputRef.current?.click()}>
            <Paperclip className="h-3.5 w-3.5 mr-1" /> Ajouter une pièce jointe
          </Button>
          <input ref={attachInputRef} type="file" accept="image/*,.pdf,.doc,.docx,.txt,.csv,.xls,.xlsx" multiple className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              const promises = files.map((f) => new Promise<AttachmentFile>((resolve) => {
                const reader = new FileReader();
                reader.onload = (ev) => resolve({ name: f.name, type: f.type, size: f.size, dataUrl: ev.target?.result as string });
                reader.readAsDataURL(f);
              }));
              Promise.all(promises).then((newFiles) => onAttachmentsChange([...attachments, ...newFiles]));
              e.target.value = "";
            }}
          />
        </div>
      )}

      {/* Knowledge Base */}
      <KnowledgeBase
        documentType={documentType}
        value={knowledgeBase}
        onChange={onKnowledgeBaseChange}
      />

      <Button type="submit" size="lg" disabled={isGenerating} className="w-full text-sm font-semibold">
        {isGenerating ? (
          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Rédaction IA en cours...</>
        ) : (
          <>Générer le document avec l'IA</>
        )}
      </Button>
    </form>
  );
};

export default GeneratorForm;
