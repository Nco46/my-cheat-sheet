import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export interface Notifications {
  notify(message: string): void;
  /** Copie automatique impossible : affiche le texte sélectionné pour une copie manuelle. */
  showManualCopy(text: string): void;
}

const NotificationsContext = createContext<Notifications | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const [manualText, setManualText] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const manualRef = useRef<HTMLTextAreaElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const notify = useCallback((next: string) => {
    setManualText(null);
    setMessage(next);
    setVisible(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setVisible(false), 2200);
  }, []);

  const showManualCopy = useCallback((text: string) => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setManualText(text);
    setVisible(false);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const close = () => setManualText(null);
    window.addEventListener('hashchange', close);
    return () => window.removeEventListener('hashchange', close);
  }, []);

  useEffect(() => {
    if (manualText === null || !manualRef.current) return;
    manualRef.current.focus();
    manualRef.current.select();
  }, [manualText]);

  const closeManual = () => {
    setManualText(null);
    returnFocus.current?.focus();
  };

  const api = useMemo(() => ({ notify, showManualCopy }), [notify, showManualCopy]);

  return (
    <NotificationsContext.Provider value={api}>
      {children}
      <div className={`toast${visible ? ' on' : ''}`} role="status" aria-live="polite">{message}</div>
      {manualText !== null && (
        <section className="manual-copy" aria-labelledby="manual-copy-title" onKeyDown={event => { if (event.key === 'Escape') closeManual(); }}>
          <h2 id="manual-copy-title">Copie automatique indisponible</h2>
          <p>Le texte est sélectionné : utilisez Ctrl+C, puis fermez.</p>
          <textarea ref={manualRef} readOnly rows={2} value={manualText} aria-labelledby="manual-copy-title" spellCheck={false} />
          <div className="actions">
            <button type="button" onClick={() => manualRef.current?.select()}>Sélectionner</button>
            <button type="button" onClick={closeManual}>Fermer</button>
          </div>
        </section>
      )}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): Notifications {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error('useNotifications doit être utilisé dans <NotificationsProvider>.');
  return context;
}
