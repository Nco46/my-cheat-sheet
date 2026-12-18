import { useMemo, useState } from 'react';
import { copyText } from '../actions/clipboard';
import type { ExportScope, ImportMode } from '../domain/merge';
import type { ParsedCommands } from '../domain/schema';
import { downloadText } from '../io/download';
import { detectFormat, parseCommandText, serializeCommands, type DataFormat } from '../io/serialize';
import { useCheatSheet } from '../store/CheatSheetStore';
import { useNotifications } from '../store/notifications';
import { Modal } from './Modal';

const MIME: Record<DataFormat, string> = { yaml: 'application/yaml', json: 'application/json' };

function stamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

/** Import (fichier ou collage) YAML/JSON avec aperçu, export YAML/JSON, maintenance du stockage local. */
export function DataPanel({ onClose }: { onClose(): void }) {
  const store = useCheatSheet();
  const notifications = useNotifications();
  const [scope, setScope] = useState<ExportScope>('mine');
  const [source, setSource] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [parsed, setParsed] = useState<ParsedCommands | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [confirmReset, setConfirmReset] = useState(false);

  const mineCount = useMemo(() => store.exportCommands('mine').length, [store]);
  const preview = parsed ? store.previewImport(parsed.commands) : null;

  const exportAs = (format: DataFormat) => {
    const content = serializeCommands(store.exportCommands(scope), format);
    downloadText(`aide-memoire-${scope === 'mine' ? 'mes-commandes' : 'catalogue'}-${stamp()}.${format === 'yaml' ? 'yaml' : 'json'}`, content, MIME[format]);
    notifications.notify(`Export ${format.toUpperCase()} téléchargé.`);
  };

  const copyYaml = async () => {
    const content = serializeCommands(store.exportCommands(scope), 'yaml');
    if (await copyText(content)) notifications.notify('YAML copié.');
    else notifications.showManualCopy(content);
  };

  const analyse = (content: string, name: string) => {
    setSource(content);
    setSourceName(name);
    setParsed(content.trim() ? parseCommandText(content, detectFormat(name, content)) : null);
  };

  const runImport = () => {
    if (!parsed?.commands.length) return;
    store.importCommands(parsed.commands, mode);
    notifications.notify(`${parsed.commands.length} commande${parsed.commands.length > 1 ? 's' : ''} importée${parsed.commands.length > 1 ? 's' : ''}.`);
    setParsed(null);
    setSource('');
    setSourceName('');
  };

  return (
    <Modal title="Importer / exporter" onClose={onClose} wide>
      <div className="data-panel">
        <section aria-labelledby="export-title">
          <h3 id="export-title">Exporter</h3>
          <fieldset>
            <legend className="sr-only">Contenu exporté</legend>
            <label className="check"><input type="radio" name="scope" checked={scope === 'mine'} onChange={() => setScope('mine')} data-autofocus /> Mes ajouts et modifications ({mineCount})</label>
            <label className="check"><input type="radio" name="scope" checked={scope === 'all'} onChange={() => setScope('all')} /> Tout le catalogue ({store.commands.length})</label>
          </fieldset>
          <div className="actions">
            <button type="button" onClick={() => exportAs('yaml')}>Télécharger YAML</button>
            <button type="button" onClick={() => exportAs('json')}>Télécharger JSON</button>
            <button type="button" onClick={() => void copyYaml()}>Copier le YAML</button>
          </div>
          <p className="d">Pour intégrer vos commandes au catalogue de base : coller le YAML dans data/commands.yaml puis lancer npm run build.</p>
        </section>

        <section aria-labelledby="import-title">
          <h3 id="import-title">Importer</h3>
          <div className="field">
            <label htmlFor="import-file">Fichier YAML ou JSON</label>
            <input id="import-file" type="file" accept=".yaml,.yml,.json,application/json,application/yaml,text/yaml"
              onChange={async event => {
                const file = event.target.files?.[0];
                if (file) analyse(await file.text(), file.name);
                event.target.value = '';
              }} />
          </div>
          <div className="field">
            <label htmlFor="import-text">ou coller le contenu</label>
            <textarea id="import-text" className="mono" rows={5} spellCheck={false} value={source}
              placeholder={'commands:\n  - domain: Docker\n    title: Images locales\n    command: docker images'}
              onChange={event => analyse(event.target.value, '')} />
          </div>

          {parsed && (
            <div className="import-result" role="status">
              {sourceName && <p className="d">Fichier : {sourceName}</p>}
              {preview && parsed.commands.length > 0 && (
                <p>
                  {parsed.commands.length} commande{parsed.commands.length > 1 ? 's' : ''} lue{parsed.commands.length > 1 ? 's' : ''} :{' '}
                  {preview.added.length} nouvelle{preview.added.length > 1 ? 's' : ''}, {preview.updated.length} mise{preview.updated.length > 1 ? 's' : ''} à jour, {preview.unchanged.length} identique{preview.unchanged.length > 1 ? 's' : ''}.
                </p>
              )}
              {parsed.errors.length > 0 && (
                <ul className="error-list">
                  {parsed.errors.map((issue, index) => <li key={index}>{issue.index === null ? '' : `Commande ${issue.index + 1} — `}{issue.message}</li>)}
                </ul>
              )}
              {parsed.warnings.length > 0 && (
                <ul className="warn-list">{parsed.warnings.map((issue, index) => <li key={index}>{issue.message}</li>)}</ul>
              )}
            </div>
          )}

          <fieldset>
            <legend>Mode</legend>
            <label className="check"><input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} /> Fusionner : ajouter et mettre à jour, garder le reste</label>
            <label className="check"><input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /> Remplacer tous mes ajouts et modifications (catalogue de base conservé)</label>
          </fieldset>
          <div className="actions">
            <button type="button" className="primary" disabled={!parsed?.commands.length} onClick={runImport}>
              Importer{parsed?.commands.length ? ` ${parsed.commands.length} commande${parsed.commands.length > 1 ? 's' : ''}` : ''}
            </button>
          </div>
        </section>

        <section aria-labelledby="storage-title">
          <h3 id="storage-title">Stockage local</h3>
          <p className="d">Vos ajouts, favoris et valeurs de variables sont enregistrés dans ce navigateur uniquement.</p>
          <div className="actions">
            {store.hiddenCount > 0 && (
              <button type="button" onClick={() => { store.unhideAll(); notifications.notify('Commandes masquées réaffichées.'); }}>
                Réafficher les commandes masquées ({store.hiddenCount})
              </button>
            )}
            {confirmReset ? (
              <>
                <button type="button" className="danger" onClick={() => { store.resetAll(); setConfirmReset(false); notifications.notify('Données locales effacées.'); }}>
                  Confirmer l’effacement
                </button>
                <button type="button" onClick={() => setConfirmReset(false)}>Annuler</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirmReset(true)}>Effacer mes données locales…</button>
            )}
          </div>
          {confirmReset && <p className="warning">Ajouts, modifications, favoris et valeurs saisies seront perdus. Exportez d’abord si besoin.</p>}
        </section>
      </div>
    </Modal>
  );
}
