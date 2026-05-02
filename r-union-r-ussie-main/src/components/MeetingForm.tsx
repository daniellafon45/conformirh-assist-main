import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, X, FileText, Loader2, Upload } from "lucide-react";
import KnowledgeBase, { type KnowledgeBaseData } from "@/components/documents/KnowledgeBase";
import FieldTooltip from "@/components/ui/field-tooltip";

interface MeetingFormProps {
  onGenerate: (data: MeetingData) => void;
  isGenerating: boolean;
  onChange?: (data: MeetingData) => void;
  initialData?: MeetingData;
  knowledgeBase?: KnowledgeBaseData;
  onKnowledgeBaseChange?: (data: KnowledgeBaseData) => void;
}

export interface MeetingData {
  companyName: string;
  employerAddress: string;
  employerPhone: string;
  employerEmail: string;
  companyWebsite: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  organizer: string;
  author: string;
  participants: string[];
  objectives: string;
  notes: string;
  decisions: string;
  nextSteps: string;
  additionalNotes: string;
  logo: string | null;
}

const MeetingForm = ({ onGenerate, isGenerating, onChange, initialData, knowledgeBase, onKnowledgeBaseChange }: MeetingFormProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<MeetingData>(
    initialData || {
      companyName: "",
      employerAddress: "",
      employerPhone: "",
      employerEmail: "",
      companyWebsite: "",
      title: "",
      date: new Date().toISOString().split("T")[0],
      startTime: "",
      endTime: "",
      location: "",
      organizer: "",
      author: "",
      participants: [""],
      objectives: "",
      notes: "",
      decisions: "",
      nextSteps: "",
      additionalNotes: "",
      logo: null,
    }
  );

  useEffect(() => {
    if (initialData) setData(initialData);
  }, [initialData]);

  const updateData = (updates: Partial<MeetingData>) => {
    setData((prev) => {
      const next = { ...prev, ...updates };
      onChange?.(next);
      return next;
    });
  };

  const addParticipant = () => updateData({ participants: [...data.participants, ""] });
  const removeParticipant = (i: number) =>
    updateData({ participants: data.participants.filter((_, idx) => idx !== i) });
  const updateParticipant = (i: number, value: string) =>
    updateData({ participants: data.participants.map((p, idx) => (idx === i ? value : p)) });

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => updateData({ logo: ev.target?.result as string });
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    updateData({ logo: null });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Logo */}
      <div>
        <Label className="text-foreground font-medium text-sm">Logo (optionnel)</Label>
        <div className="mt-1 flex items-center gap-3">
          {data.logo ? (
            <div className="relative">
              <img src={data.logo} alt="Logo" className="h-12 w-auto max-w-[160px] object-contain rounded border p-1" />
              <Button type="button" variant="ghost" size="icon" onClick={removeLogo}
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

      {/* Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <Label htmlFor="companyName" className="text-foreground font-medium text-sm">Nom de l'entreprise <FieldTooltip text="Nom légal de l'entreprise. Synchronisé avec l'en-tête et le pied de page." /></Label>
          <Input id="companyName" placeholder="Nom légal de l'entreprise" value={data.companyName}
            onChange={(e) => updateData({ companyName: e.target.value })} className="mt-1" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="employerAddress" className="text-foreground font-medium text-sm">Adresse de l'entreprise <FieldTooltip text="Adresse de l'entreprise. Synchronisée avec l'en-tête et le pied de page." /></Label>
          <Input id="employerAddress" placeholder="Adresse complète" value={data.employerAddress}
            onChange={(e) => updateData({ employerAddress: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="employerPhone" className="text-foreground font-medium text-sm">Téléphone de l'entreprise <FieldTooltip text="Téléphone principal. Synchronisé avec l'en-tête et le pied de page." /></Label>
          <Input id="employerPhone" placeholder="Ex: 514 555-1234" value={data.employerPhone}
            onChange={(e) => updateData({ employerPhone: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="employerEmail" className="text-foreground font-medium text-sm">Courriel de l'entreprise <FieldTooltip text="Courriel principal. Synchronisé avec l'en-tête et le pied de page." /></Label>
          <Input id="employerEmail" placeholder="rh@entreprise.ca" value={data.employerEmail}
            onChange={(e) => updateData({ employerEmail: e.target.value })} className="mt-1" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="companyWebsite" className="text-foreground font-medium text-sm">Site web de l'entreprise <FieldTooltip text="Site web de l'entreprise. Synchronisé avec l'en-tête et le pied de page." /></Label>
          <Input id="companyWebsite" placeholder="https://www.entreprise.ca" value={data.companyWebsite}
            onChange={(e) => updateData({ companyWebsite: e.target.value })} className="mt-1" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="title" className="text-foreground font-medium text-sm">Titre de la réunion <FieldTooltip text="Donnez un titre clair et descriptif à votre réunion." /></Label>
          <Input id="title" placeholder="Ex: Réunion de suivi projet X" value={data.title}
            onChange={(e) => updateData({ title: e.target.value })} className="mt-1" required />
        </div>
        <div>
          <Label htmlFor="date" className="text-foreground font-medium text-sm">Date <FieldTooltip text="Date à laquelle la réunion a eu lieu." /></Label>
          <Input id="date" type="date" value={data.date}
            onChange={(e) => updateData({ date: e.target.value })} className="mt-1" required />
        </div>
        <div>
          <Label htmlFor="location" className="text-foreground font-medium text-sm">Lieu / Plateforme <FieldTooltip text="Salle physique ou plateforme virtuelle (Teams, Zoom, etc.)." /></Label>
          <Input id="location" placeholder="Salle A3 / Teams" value={data.location}
            onChange={(e) => updateData({ location: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="startTime" className="text-foreground font-medium text-sm">Heure de début <FieldTooltip text="Heure à laquelle la réunion a débuté." /></Label>
          <Input id="startTime" type="time" value={data.startTime}
            onChange={(e) => updateData({ startTime: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="endTime" className="text-foreground font-medium text-sm">Heure de fin <FieldTooltip text="Heure à laquelle la réunion s'est terminée." /></Label>
          <Input id="endTime" type="time" value={data.endTime}
            onChange={(e) => updateData({ endTime: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="organizer" className="text-foreground font-medium text-sm">Organisateur <FieldTooltip text="Personne qui a convoqué la réunion." /></Label>
          <Input id="organizer" placeholder="Nom de l'organisateur" value={data.organizer}
            onChange={(e) => updateData({ organizer: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="author" className="text-foreground font-medium text-sm">Rédacteur <FieldTooltip text="Personne qui prend les notes et rédige le procès-verbal." /></Label>
          <Input id="author" placeholder="Nom du rédacteur" value={data.author}
            onChange={(e) => updateData({ author: e.target.value })} className="mt-1" />
        </div>
      </div>

      {/* Participants */}
      <div>
        <Label className="text-foreground font-medium text-sm">Participants <FieldTooltip text="Ajoutez le nom de chaque participant présent à la réunion." /></Label>
        <div className="space-y-1.5 mt-1">
          {data.participants.map((p, i) => (
            <div key={i} className="flex gap-1.5">
              <Input placeholder={`Participant ${i + 1}`} value={p}
                onChange={(e) => updateParticipant(i, e.target.value)} />
              {data.participants.length > 1 && (
                <Button type="button" variant="ghost" size="icon" onClick={() => removeParticipant(i)}
                  className="shrink-0 text-muted-foreground hover:text-destructive h-10 w-10">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addParticipant} className="mt-1.5">
          <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter
        </Button>
      </div>

      {/* Content */}
      <div>
        <Label htmlFor="objectives" className="text-foreground font-medium text-sm">Ordre du jour / Objectifs <FieldTooltip text="Les sujets prévus et les objectifs de la réunion." /></Label>
        <Textarea id="objectives" placeholder="Objectifs et ordre du jour..." value={data.objectives}
          onChange={(e) => updateData({ objectives: e.target.value })} className="mt-1 min-h-[70px]" />
      </div>
      <div>
        <Label htmlFor="notes" className="text-foreground font-medium text-sm">Points discutés <FieldTooltip text="Résumez les principaux sujets abordés pendant la réunion." /></Label>
        <Textarea id="notes" placeholder="Principaux points abordés..."
          value={data.notes} onChange={(e) => updateData({ notes: e.target.value })}
          className="mt-1 min-h-[100px]" required />
      </div>
      <div>
        <Label htmlFor="decisions" className="text-foreground font-medium text-sm">Décisions prises <FieldTooltip text="Les décisions importantes prises lors de la réunion." /></Label>
        <Textarea id="decisions" placeholder="Décisions importantes..." value={data.decisions}
          onChange={(e) => updateData({ decisions: e.target.value })} className="mt-1 min-h-[70px]" />
      </div>
      <div>
        <Label htmlFor="nextSteps" className="text-foreground font-medium text-sm">Prochaines étapes <FieldTooltip text="Actions à réaliser après la réunion, avec responsables et échéances." /></Label>
        <Textarea id="nextSteps" placeholder="Actions à mener..."
          value={data.nextSteps} onChange={(e) => updateData({ nextSteps: e.target.value })}
          className="mt-1 min-h-[70px]" />
      </div>
      <div>
        <Label htmlFor="additionalNotes" className="text-foreground font-medium text-sm">Notes additionnelles <FieldTooltip text="Informations complémentaires à inclure dans le procès-verbal." /></Label>
        <Textarea id="additionalNotes" placeholder="Remarques complémentaires..."
          value={data.additionalNotes} onChange={(e) => updateData({ additionalNotes: e.target.value })}
          className="mt-1 min-h-[70px]" />
      </div>

      {/* Knowledge Base */}
      {knowledgeBase && onKnowledgeBaseChange && (
        <KnowledgeBase
          documentType="proces-verbal"
          value={knowledgeBase}
          onChange={onKnowledgeBaseChange}
        />
      )}

      <Button type="submit" size="lg" disabled={isGenerating} className="w-full text-sm font-semibold">
        {isGenerating ? (
          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Rédaction IA en cours...</>
        ) : (
          <><FileText className="h-4 w-4 mr-2" /> Générer le procès-verbal avec l'IA</>
        )}
      </Button>
    </form>
  );
};

export default MeetingForm;
