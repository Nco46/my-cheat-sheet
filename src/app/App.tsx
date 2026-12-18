import { useEffect, useMemo, useRef, useState } from 'react';
import { CommandEditor } from '../components/CommandEditor';
import { DataPanel } from '../components/DataPanel';
import { baseIssues } from '../data/baseCommands';
import { useCheatSheet } from '../store/CheatSheetStore';
import { defaultViewId, views } from '../views/registry';
import { AppUiContext, type AppUi, type EditorRequest } from './AppUi';
import { HelpPanel } from './HelpPanel';
import { useHashRoute } from './useHashRoute';
import { useTheme } from './useTheme';

const viewIds = views.map(view => view.id);

export function App() {
  const store = useCheatSheet();
  const route = useHashRoute(viewIds, defaultViewId);
  const view = views.find(item => item.id === route) ?? views[0];
  const [editor, setEditor] = useState<EditorRequest | null>(null);
  const [dataOpen, setDataOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const main = useRef<HTMLElement>(null);
  const modalOpen = editor !== null || dataOpen || helpOpen;

  const ui = useMemo<AppUi>(() => ({ openEditor: setEditor, openData: () => setDataOpen(true) }), []);

  // « / » place le focus dans la recherche de la vue courante (hors champs de saisie ; Ctrl+K reste au navigateur).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || modalOpen) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const search = main.current?.querySelector<HTMLInputElement>('[data-search]');
      if (!search) return;
      event.preventDefault();
      search.focus();
      search.select();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  return (
    <AppUiContext.Provider value={ui}>
      <header className="topbar">
        <div className="w topbar-in">
          <span className="brand">Aide-mémoire</span>
          <nav aria-label="Vues" className="tabs">
            {views.map(item => (
              <a key={item.id} href={`#/${item.id}`} aria-current={item.id === view.id ? 'page' : undefined}>{item.label}</a>
            ))}
          </nav>
          <div className="top-actions">
            <button type="button" onClick={() => setEditor({ mode: 'create' })}>+ Ajouter</button>
            <button type="button" onClick={() => setDataOpen(true)}>Importer / exporter</button>
            <button type="button" className="icon-btn" onClick={toggle} aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'} title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}>{theme === 'dark' ? '☀' : '☾'}</button>
            <button type="button" className="icon-btn" onClick={() => setHelpOpen(true)} aria-label="Aide" title="Aide">?</button>
          </div>
        </div>
      </header>
      {store.storageError && <p className="banner w" role="alert">{store.storageError}</p>}
      {baseIssues.length > 0 && (
        <p className="banner w" role="alert">
          data/commands.yaml : {baseIssues.length} problème{baseIssues.length > 1 ? 's' : ''} — {baseIssues.map(issue => issue.message).join(' ; ')}
        </p>
      )}
      <main ref={main} aria-label={view.label}>
        <view.Component key={view.id} />
      </main>
      {editor && <CommandEditor request={editor} onClose={() => setEditor(null)} />}
      {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} />}
      {dataOpen && <DataPanel onClose={() => setDataOpen(false)} />}
    </AppUiContext.Provider>
  );
}
