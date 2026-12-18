import { useRef, useState } from 'react';
import { primaryAction } from '../../actions/registry';
import { useAppUi } from '../../app/AppUi';
import { FavoriteButton, RiskBadges } from '../../components/Badges';
import { CommandWorkbench } from '../../components/CommandWorkbench';
import { slugify } from '../../domain/ids';
import { searchCommands } from '../../domain/search';
import type { ResolvedCommand } from '../../domain/types';
import { displayCommand, extractVariables, fillCommand } from '../../domain/variables';
import { useCheatSheet } from '../../store/CheatSheetStore';
import { useNotifications } from '../../store/notifications';

const ALL = 'Tous';

/** Accueil : cartes par domaine montrant les favoris, recherche instantanée (comportement de proto_claude). */
export function FavoritesView() {
  const { commands, domains } = useCheatSheet();
  const ui = useAppUi();
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState(ALL);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const list = useRef<HTMLDivElement>(null);
  const home = !query.trim() && domain === ALL;
  const results = home ? [] : searchCommands(commands.filter(command => domain === ALL || command.domain === domain), query);

  return (
    <div className="favorites">
      <div className="search-bar">
        <div className="w">
          <label className="sr-only" htmlFor="fav-search">Rechercher une commande</label>
          <input
            id="fav-search"
            data-search
            className="search"
            type="search"
            placeholder="Chercher : port, log, disque, prune…   ( / )"
            autoComplete="off"
            value={query}
            onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter') {
                event.preventDefault();
                list.current?.querySelector<HTMLButtonElement>('.row-btn')?.click();
              } else if (event.key === 'Escape') setQuery('');
            }}
          />
          <div className="chips" role="group" aria-label="Filtrer par domaine">
            {[ALL, ...domains].map(item => (
              <button key={item} type="button" className={`chip${item === domain ? ' on' : ''}`} aria-pressed={item === domain} onClick={() => setDomain(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="w fav-body" ref={list}>
        {home ? (
          <div className="grid">
            {domains.map(name => {
              const items = commands.filter(command => command.domain === name);
              const favorites = items.filter(command => command.favorite);
              const showAll = expanded[name] || !favorites.length;
              return (
                <section key={name} className="card" aria-labelledby={`card-${slugify(name)}`}>
                  <h2 id={`card-${slugify(name)}`}>{name}</h2>
                  {(showAll ? items : favorites).map(command => <FavoriteRow key={command.id} command={command} />)}
                  {favorites.length > 0 && items.length > favorites.length && (
                    <button type="button" className="more" aria-expanded={!!expanded[name]} onClick={() => setExpanded(current => ({ ...current, [name]: !current[name] }))}>
                      {expanded[name] ? 'Réduire' : `Tout voir (${items.length})`}
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        ) : (
          <section className="card results" aria-label="Résultats">
            <p className="d count" role="status">{results.length} résultat{results.length > 1 ? 's' : ''}</p>
            {results.map(command => <FavoriteRow key={command.id} command={command} showDomain={domain === ALL} />)}
            {!results.length && (
              <div className="empty">
                <p>Aucune commande ne correspond{query.trim() ? ` à « ${query.trim()} »` : ''}.</p>
                <button type="button" className="more" onClick={() => ui.openEditor({ mode: 'create', draft: { title: query.trim(), domain: domain === ALL ? '' : domain } })}>
                  Ajouter cette commande
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/** Ligne : clic = copie directe, ou ouverture des champs si la commande a des variables ou est destructive. */
function FavoriteRow({ command, showDomain = false }: { command: ResolvedCommand; showDomain?: boolean }) {
  const store = useCheatSheet();
  const notifications = useNotifications();
  const [open, setOpen] = useState(false);
  const needsPanel = extractVariables(command.command).length > 0 || command.risk === 'danger';
  const panelId = `fav-panel-${command.id}`;

  const act = () => {
    if (needsPanel) setOpen(value => !value);
    else void primaryAction(command).run(fillCommand(command.command, store.values), command, notifications);
  };

  return (
    <div className={`row${open ? ' open' : ''}`}>
      <div className="row-line">
        <button
          type="button"
          className="row-btn"
          onClick={act}
          aria-expanded={needsPanel ? open : undefined}
          aria-controls={needsPanel ? panelId : undefined}
          title={needsPanel ? 'Compléter puis copier' : 'Copier'}
        >
          <code>{displayCommand(command.command)}</code>
          <span className="d">
            {showDomain && <span className="dom">{command.domain} · </span>}
            {command.title}
          </span>
        </button>
        <RiskBadges command={command} quiet />
        <FavoriteButton command={command} onToggle={() => store.toggleFavorite(command.id)} />
      </div>
      {open && (
        <div id={panelId} className="row-panel">
          <CommandWorkbench command={command} idPrefix={`fav-${command.id}`} autoFocus />
          {command.warning && <p className="warning">{command.warning}</p>}
        </div>
      )}
    </div>
  );
}
