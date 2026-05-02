import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { getFilteredCategories } from "@/lib/generators/configs";
import type { UserProfile } from "@/lib/generators/types";
import { Search, X, Briefcase, User } from "lucide-react";
import { Input } from "@/components/ui/input";

const STORAGE_KEY = "user_profile_preference";

const infoBadgeColors: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  blue: "bg-sky-50 text-sky-700 border-sky-200",
  orange: "bg-amber-50 text-amber-700 border-amber-200",
};

function getInfoBadgeColor(text: string): string {
  if (text.includes("calculé") || text.includes("Calcul") || text.includes("intégré")) return infoBadgeColors.blue;
  if (text.includes("Conformité") || text.includes("garantie")) return infoBadgeColors.orange;
  return infoBadgeColors.green;
}

const DocumentsListing = () => {
  const [profile, setProfile] = useState<"rh" | "emp">(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "emp" ? "emp" : "rh";
  });
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, profile);
  }, [profile]);

  const switchProfile = (p: "rh" | "emp") => {
    if (p === profile) return;
    setIsTransitioning(true);
    setSearch("");
    setActiveCategory(null);
    setTimeout(() => {
      setProfile(p);
      setIsTransitioning(false);
    }, 200);
  };

  const categories = getFilteredCategories(profile);
  const isEmp = profile === "emp";

  // Filter by search and category
  const filteredCategories = useMemo(() => {
    let cats = categories;
    if (activeCategory) {
      cats = cats.filter((c) => c.id === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      cats = cats
        .map((cat) => ({
          ...cat,
          generators: cat.generators.filter((gen) => {
            const title = isEmp && gen.empTitle ? gen.empTitle : gen.shortTitle;
            const desc = isEmp && gen.empDescription ? gen.empDescription : gen.description;
            return title.toLowerCase().includes(q) || desc.toLowerCase().includes(q);
          }),
        }))
        .filter((cat) => cat.generators.length > 0);
    }
    return cats;
  }, [categories, search, activeCategory, isEmp]);

  const totalResults = filteredCategories.reduce((acc, c) => acc + c.generators.length, 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="gradient-hero">
        <div className="container py-6 md:py-8 text-center">
          <h1 className="text-2xl md:text-3xl font-display font-bold text-primary-foreground tracking-tight">
            {isEmp ? "Mes documents employé" : "Générateurs de documents RH"}
          </h1>
          <p className="text-primary-foreground/80 text-sm max-w-xl mx-auto mt-2">
            {isEmp
              ? "Générez facilement vos formulaires du quotidien : congés, dépenses, heures, déplacements."
              : "Documents professionnels conformes aux lois québécoises 2025–2026 pour PME."}
          </p>
        </div>
      </header>

      <main className="container py-6 max-w-6xl">
        {/* Profile toggle */}
        <div className="flex flex-col items-center gap-3 mb-6">
          <div className="flex items-center gap-2 bg-muted/50 border rounded-full p-1">
            <span className="text-xs text-muted-foreground font-medium pl-3 pr-1">Je suis :</span>
            <button
              type="button"
              onClick={() => switchProfile("rh")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                profile === "rh"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <Briefcase className="h-4 w-4" />
              Gestionnaire / RH
            </button>
            <button
              type="button"
              onClick={() => switchProfile("emp")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                profile === "emp"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <User className="h-4 w-4" />
              Employé
            </button>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative max-w-md mx-auto mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Rechercher un document…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-9 rounded-full bg-muted/40 border"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          <button
            type="button"
            onClick={() => setActiveCategory(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              !activeCategory
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:bg-muted"
            }`}
          >
            Tout
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                activeCategory === cat.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:bg-muted"
              }`}
            >
              {cat.title}
            </button>
          ))}
        </div>

        {/* Results count when filtering */}
        {(search || activeCategory) && (
          <p className="text-xs text-muted-foreground text-center mb-4">
            {totalResults} document{totalResults !== 1 ? "s" : ""} trouvé{totalResults !== 1 ? "s" : ""}
          </p>
        )}

        {/* Categories */}
        <div
          className={`space-y-10 transition-opacity duration-200 ${isTransitioning ? "opacity-0" : "opacity-100"}`}
        >
          {filteredCategories.map((category) => (
            <section key={category.id}>
              <h2 className="text-lg font-display font-bold text-foreground mb-4 pb-2 border-b">
                {category.title}
              </h2>
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {category.generators.map((gen) => {
                  const href = `/outils/documents/${gen.id}`;
                  const title = isEmp && gen.empTitle ? gen.empTitle : gen.shortTitle;
                  const desc = isEmp && gen.empDescription ? gen.empDescription : gen.description;
                  const btnLabel = isEmp && gen.empButtonLabel ? gen.empButtonLabel : "Utiliser";

                  return (
                    <Link
                      key={gen.id}
                      to={href}
                      className={`group block rounded-xl border bg-card shadow-card hover:shadow-elevated transition-all duration-200 hover:-translate-y-0.5 ${
                        isEmp ? "p-5 sm:p-6" : "p-5"
                      }`}
                    >
                      <div className="mb-2">
                        <h3 className={`font-semibold text-foreground group-hover:text-primary transition-colors leading-tight ${
                          isEmp ? "text-base" : "text-sm"
                        }`}>
                          {title}
                        </h3>
                      </div>
                      <p className={`text-muted-foreground leading-relaxed mb-3 ${isEmp ? "text-sm" : "text-xs"}`}>
                        {desc}
                      </p>
                      {/* Info badge for employee mode */}
                      {isEmp && gen.infoBadge && (
                        <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border mb-3 ${getInfoBadgeColor(gen.infoBadge)}`}>
                          {gen.infoBadge}
                        </div>
                      )}
                      {/* Badge « Obligation légale » retiré à la demande */}
                      <div className="flex justify-end">
                        <span className="text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                          {btnLabel} →
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}

          {totalResults === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-sm">Aucun document trouvé pour « {search} »</p>
              <button type="button" onClick={() => { setSearch(""); setActiveCategory(null); }} className="text-primary text-sm mt-2 hover:underline">
                Réinitialiser les filtres
              </button>
            </div>
          )}
        </div>

        <div className="mt-12 rounded-lg border bg-muted/30 p-6 text-center">
          <p className="text-xs text-muted-foreground">
            Tous les documents générés incluent une mention légale. Ils ne constituent pas un avis juridique.
            Consultez un CRHA/CRIA ou un avocat en droit du travail pour validation.
          </p>
        </div>
      </main>
    </div>
  );
};

export default DocumentsListing;
