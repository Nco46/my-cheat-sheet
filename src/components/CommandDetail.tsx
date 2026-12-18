import { useEffect, useRef, useState } from 'react';
import { useAppUi } from '../app/AppUi';
import { detailSectionsFor } from '../details/registry';
import { stripResolved } from '../domain/merge';
import type { ResolvedCommand } from '../domain/types';
import { useCheatSheet } from '../store/CheatSheetStore';
import { useNotifications } from '../store/notifications';
import { RiskBadges } from './Badges';
import { CommandWorkbench } from './CommandWorkbench';

interface DetailProps {
  command: ResolvedCommand;
  idPrefix: string;
  /** Incrémenté pour placer le focus sur le premier champ (ou l'action principale). */
  focusRequest?: number;
}

const ORIGIN_LABELS = { base: null, modified: 'Personnalisée', user: 'Ajout personnel' } as const;

/**
 * Fiche d'une commande, partagée par Catalogue et Palette.
 * Niveau 1 : l'essentiel, visible immédiatement. Niveau 2 : dépliable, sections du registre details/.
 * Le parent utilise key={command.id} pour réinitialiser l'état à chaque commande.
 */
export function CommandDetail({ command, idPrefix, focusRequest = 0 }: DetailProps) {
  const store = useCheatSheet();
  const ui = useAppUi();
  const { notify } = useNotifications();
  const root = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const sections = detailSectionsFor(command);
  const origin = ORIGIN_LABELS[command.origin];
  const isBase = store.base.some(item => item.id === command.id);

  useEffect(() => {
    if (!focusRequest) return;
    root.current?.querySelector<HTMLElement>('.vars input, .cp')?.focus();
  }, [focusRequest]);

  const remove = () => {
    store.deleteCommand(command.id);
    notify(isBase ? `« ${command.title} » masquée. Réaffichage possible via Importer / exporter.` : `« ${command.title} » supprimée.`);
  };

  return (
    <article ref={root} className="detail" aria-labelledby={`${idPrefix}-title`}>
      <div className="detail-meta">
        <span className="tag">{command.domain}</span>
        <RiskBadges command={command} showRead />
        {origin && <span className="tag origin">{origin}</span>}
      </div>
      <h2 id={`${idPrefix}-title`} tabIndex={-1}>{command.title}</h2>
      <CommandWorkbench command={command} idPrefix={idPrefix} />
      {command.description && <p className="desc">{command.description}</p>}
      {command.usage && <p className="usage"><strong>Utilisation : </strong>{command.usage}</p>}
      {command.warning && <p className="warning">{command.warning}</p>}
      {command.aliases.length > 0 && <p className="d">Mots-clés : {command.aliases.join(', ')}</p>}

      <div className="detail-actions">
        <button type="button" aria-pressed={command.favorite} onClick={() => store.toggleFavorite(command.id)}>
          {command.favorite ? '★ Favori' : '☆ Ajouter aux favoris'}
        </button>
        <button type="button" onClick={() => ui.openEditor({ mode: 'edit', command: stripResolved(command) })}>Modifier</button>
        <button type="button" onClick={() => ui.openEditor({ mode: 'duplicate', command: stripResolved(command) })}>Dupliquer</button>
        {command.origin === 'modified' && (
          <button type="button" onClick={() => { store.resetCommand(command.id); notify('Version d’origine rétablie.'); }}>Rétablir l’original</button>
        )}
        {confirmRemove ? (
          <>
            <button type="button" className="danger" onClick={remove}>{isBase ? 'Confirmer le masquage' : 'Confirmer la suppression'}</button>
            <button type="button" onClick={() => setConfirmRemove(false)}>Annuler</button>
          </>
        ) : (
          <button type="button" onClick={() => setConfirmRemove(true)}>{isBase ? 'Masquer' : 'Supprimer'}</button>
        )}
      </div>

      <div className="level2">
        <button type="button" className="disclosure" aria-expanded={expanded} aria-controls={`${idPrefix}-more`} onClick={() => setExpanded(value => !value)}>
          <span className="tri" aria-hidden="true">▸</span> Plus de détails
        </button>
        <div id={`${idPrefix}-more`} className="level2-body" hidden={!expanded}>
          {sections.length ? (
            sections.map(section => (
              <section key={section.id}>
                <h3>{section.title}</h3>
                <section.Component command={command} />
              </section>
            ))
          ) : (
            <p className="d">Pas encore de contenu de niveau 2 pour cette commande.</p>
          )}
        </div>
      </div>
    </article>
  );
}
