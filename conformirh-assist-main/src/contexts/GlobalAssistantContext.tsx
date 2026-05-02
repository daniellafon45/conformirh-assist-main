import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

type GlobalAssistantContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
};

const GlobalAssistantContext = createContext<GlobalAssistantContextValue | null>(null);

export function GlobalAssistantProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = useCallback(() => setOpen((o) => !o), []);

  const value = useMemo(
    () => ({
      open,
      setOpen,
      toggle,
    }),
    [open]
  );

  return <GlobalAssistantContext.Provider value={value}>{children}</GlobalAssistantContext.Provider>;
}

export function useGlobalAssistant() {
  const ctx = useContext(GlobalAssistantContext);
  if (!ctx) throw new Error('useGlobalAssistant must be used within GlobalAssistantProvider');
  return ctx;
}
