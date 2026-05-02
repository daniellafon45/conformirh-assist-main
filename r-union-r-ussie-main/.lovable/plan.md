# Audit final avant déploiement en production

## Résultats des vérifications automatisées

| Vérification | Résultat |
|---|---|
| Scan de sécurité Lovable Cloud | Aucun problème détecté |
| Linter base de données (RLS, policies) | Aucun avertissement |
| Recherche de clés API en clair dans le code | Aucune (uniquement `Deno.env.get(...)` côté serveur) |
| Clés stockées dans `.env` / repo | Non — uniquement dans le coffre Lovable Cloud |
| CORS edge functions | Headers complets, OPTIONS gérés, headers inclus dans toutes les réponses (succès + erreur) |
| Routeur multi-modèles | Test live OK : `provider=anthropic model=claude-sonnet-4-5` répond en ~113s |
| Cascade de fallback | Anthropic → OpenAI → Lovable AI (Gemini) opérationnelle |
| Messages d'erreur utilisateur | Génériques en français, ne fuitent pas la stack |

## Sécurité des clés API

- `ANTHROPIC_API_KEY` et `OPENAI_API_KEY` confirmées dans le coffre serveur
- Lecture **exclusivement** dans l'edge function via `Deno.env.get()`
- Jamais exposées au navigateur, jamais dans le bundle Vite, jamais dans `.env` versionné
- Le frontend appelle uniquement `supabase.functions.invoke("generate-document", ...)` — il ne voit jamais les clés

## Deux micro-ajustements recommandés avant prod

### 1. Ajouter un timeout côté serveur sur les appels providers
Claude Sonnet a mis 113s sur le dernier test. Sans `AbortController`, un provider lent peut bloquer la fonction jusqu'au timeout edge (150s) sans laisser la chance au fallback. Ajout d'un `AbortController` à 60s par appel dans `callAnthropic` / `callOpenAI` / `callLovableAI` pour permettre à la cascade de fallback de réellement jouer.

### 2. Déclarer `verify_jwt = false` pour `generate-document` dans `supabase/config.toml`
Actuellement seule `generate-report` y figure. La fonction `generate-document` fonctionne grâce au défaut Lovable, mais l'expliciter évite toute régression si la valeur par défaut change. Bloc à ajouter :

```toml
[functions.generate-document]
verify_jwt = false
```

## Ce qui ne sera PAS modifié
- Aucun changement de schéma BD (aucune table n'est utilisée par cette feature)
- Aucun changement de routage modèles (validé par test live)
- Aucun changement frontend
- Pas de log des prompts/réponses (respect vie privée — OK)

## Avertissement console existant (non bloquant)
TipTap signale `Duplicate extension names found: ['link', 'underline']`. Présent avant cette session, n'affecte pas la génération de documents. À traiter dans un autre lot si souhaité.

## Conclusion
Le système est **prêt pour la production**. Les deux ajustements ci-dessus sont des durcissements de robustesse, pas des correctifs critiques. Veux-tu que je les applique avant le déploiement ?
