
import { useState } from 'react';
import { generateAllSystemTemplates } from '@/lib/admin-generator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function AdminSetup() {
  const [token, setToken] = useState('');
  const [logs, setLogs] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    if (token !== import.meta.env.VITE_SETUP_SECRET_TOKEN) {
      toast.error('Token incorrect');
      return;
    }

    setIsGenerating(true);
    setLogs(['Démarrage de la génération...']);
    
    try {
      await generateAllSystemTemplates((msg) => {
        setLogs(prev => [...prev, msg]);
      });
      toast.success('Génération terminée');
    } catch (err: any) {
      toast.error(`Erreur critique: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-10 px-6">
      <Card className="border-2 border-primary/20 shadow-xl overflow-hidden rounded-3xl">
        <CardHeader className="bg-primary/5 p-8 border-b border-primary/10">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
              <Icon name="settings" className="h-6 w-6 text-white" />
            </div>
            <div>
              <CardTitle className="text-2xl font-black">Configuration Initiale (Admin)</CardTitle>
              <p className="text-muted-foreground text-sm font-medium">Génération de la bibliothèque de 30 modèles système</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-8 space-y-8">
          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Authentification de Sécurité</h3>
            <div className="flex gap-3">
              <Input 
                type="password" 
                placeholder="Entrez le SETUP_SECRET_TOKEN..." 
                value={token} 
                onChange={e => setToken(e.target.value)}
                className="h-12 rounded-xl border-slate-200"
              />
              <Button 
                onClick={handleGenerate} 
                className="h-12 px-8 rounded-xl bg-primary hover:bg-primary/90 text-white font-black transition-all"
                disabled={isGenerating || !token}
              >
                {isGenerating ? (
                  <Icon name="loader2" className="h-5 w-5 animate-spin mr-2" />
                ) : (
                  <Icon name="database" className="h-5 w-5 mr-2" />
                )}
                LANCER LA GÉNÉRATION
              </Button>
            </div>
          </div>

          {logs.length > 0 && (
            <div className="space-y-4 pt-4">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Journal d'Exécution</h3>
              <div className="bg-slate-900 text-teal-400 font-mono text-xs p-6 rounded-2xl h-[400px] overflow-y-auto scrollbar-hide space-y-2 border border-slate-800 shadow-inner">
                {logs.map((log, i) => (
                  <div key={i} className="flex gap-3">
                    <span className="text-slate-600">[{new Date().toLocaleTimeString()}]</span>
                    <span>{log}</span>
                  </div>
                ))}
                {isGenerating && <div className="animate-pulse flex items-center gap-2"><span>_</span><div className="h-1 w-2 bg-teal-400" /></div>}
              </div>
            </div>
          )}

          <div className="bg-amber-50 border border-amber-100 p-6 rounded-2xl flex gap-4">
            <Icon name="priority_high" className="h-6 w-6 text-amber-600 flex-shrink-0" />
            <div className="space-y-1">
              <h4 className="text-sm font-black text-amber-900 uppercase tracking-tight">Attention : Opération Destructive</h4>
              <p className="text-xs text-amber-700/80 leading-relaxed font-medium">
                Cette opération va générer 30 documents complets via Claude API. 
                Une fois terminée, elle ne doit être relancée que si vous souhaitez 
                mettre à jour la base de référence. Les modèles existants ne seront pas écrasés grâce à l'incrémentation de version.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
