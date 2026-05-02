import { Icon } from '@/components/ui/icon';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useGlobalAssistant } from '@/contexts/GlobalAssistantContext';
import { buildGlobalUserContext } from '@/lib/build-global-user-context';
import { sendGlobalProfileMessage, type GlobalChatTurn } from '@/lib/global-profile-assistant';
import { useAIPreferences } from '@/hooks/useAIPreferences';
import { useCompany } from '@/hooks/useCompany';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export function GlobalAssistantChat() {
  const { t } = useTranslation();
  const { open, setOpen } = useGlobalAssistant();
  const { activeCompanyId } = useCompany();
  const { preferences } = useAIPreferences(activeCompanyId);
  const [contextText, setContextText] = useState('');
  const [contextLoading, setContextLoading] = useState(false);
  const [contextError, setContextError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setContextError(null);
    setMessages([]);
    setInput('');
    let cancelled = false;
    (async () => {
      setContextLoading(true);
      try {
        const ctx = await buildGlobalUserContext();
        if (!cancelled) setContextText(ctx);
      } catch (e: unknown) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : 'Impossible de charger le contexte';
          setContextError(msg);
          toast.error(msg);
        }
      } finally {
        if (!cancelled) setContextLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending || contextLoading || contextError || !contextText) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setSending(true);

    try {
      const history: GlobalChatTurn[] = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const reply = await sendGlobalProfileMessage(text, contextText, history, {
        customApiKey: preferences?.custom_api_key,
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl flex flex-col p-0 gap-0 h-[100dvh] max-h-[100dvh]"
      >
        <SheetHeader className="p-4 pb-3 border-b border-border text-left space-y-1 shrink-0 pr-12">
          <SheetTitle className="flex items-center gap-2 text-lg font-black">
            <Icon name="sparkles" className="h-5 w-5 text-primary" />
            {t('global_assistant.title')}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground font-medium">
            {t('global_assistant.description')}
          </SheetDescription>
          {contextLoading && (
            <p className="text-[10px] font-bold text-primary flex items-center gap-1.5 pt-1">
              <Icon name="loader2" className="h-3.5 w-3.5 animate-spin" />
              {t('global_assistant.loading_context')}
            </p>
          )}
          {contextError && (
            <p className="text-[10px] font-bold text-destructive pt-1">{contextError}</p>
          )}
          {!contextLoading && !contextError && contextText && (
            <p className="text-[10px] text-muted-foreground pt-1">{t('global_assistant.context_ready')}</p>
          )}
        </SheetHeader>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 bg-muted/30">
          {messages.length === 0 && !sending && (
            <p className="text-sm text-muted-foreground text-center py-8 px-2">{t('global_assistant.empty_hint')}</p>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                'rounded-2xl px-3 py-2.5 text-sm max-w-[95%] whitespace-pre-wrap leading-relaxed',
                m.role === 'user'
                  ? 'ml-auto bg-primary text-primary-foreground font-medium'
                  : 'mr-auto bg-card border border-border shadow-sm'
              )}
            >
              {m.content}
            </div>
          ))}
          {sending && (
            <div className="mr-auto rounded-2xl px-3 py-2.5 bg-card border border-border text-sm text-muted-foreground flex items-center gap-2">
              <Icon name="loader2" className="h-4 w-4 animate-spin" />
              {t('global_assistant.thinking')}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="p-3 border-t border-border bg-card shrink-0 space-y-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('global_assistant.placeholder')}
            disabled={sending || contextLoading || !!contextError || !contextText}
            className="min-h-[72px] max-h-[160px] rounded-xl text-sm resize-y"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
          />
          <Button
            type="button"
            className="w-full rounded-xl font-black gap-2"
            disabled={sending || contextLoading || !!contextError || !contextText.trim() || !input.trim()}
            onClick={() => void handleSend()}
          >
            {sending ? (
              <>
                <Icon name="loader2" className="h-4 w-4 animate-spin" />
                {t('global_assistant.sending')}
              </>
            ) : (
              <>
                <Icon name="arrow_right" className="h-4 w-4" />
                {t('global_assistant.send')}
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
