import { useRef, useState } from 'react';
import { useAppUi } from '../../app/AppUi';
import { FavoriteButton, RiskBadges } from '../../components/Badges';
import { CommandDetail } from '../../components/CommandDetail';
import { searchCommands } from '../../domain/search';
import { RISK_LABELS, type Risk } from '../../domain/types';
import { displayCommand } from '../../domain/variables';
import { useCheatSheet } from '../../store/CheatSheetStore';

/** Catalogue : tableau dense filtrable + fiche (niveau 1, niveau 2 dépliable) à côté. */
export function CatalogView() {
  const { commands, domains, toggleFavorite } = useCheatSheet();
  const ui = useAppUi();
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('');
  const [risk, setRisk] = useState<Risk | ''>('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  const filtered = searchCommands(
    commands.filter(command =>
      (!domain || command.domain === domain) && (!risk || command.risk === risk) && (!favoritesOnly || command.favorite)),
    query,
  );
  const selected = filtered.find(command => command.id === selectedId) ?? filtered[0];

  const select = (id: string) => {
    setSelectedId(id);
    if (window.matchMedia?.('(max-width: 760px)').matches) detailRef.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <div className="w catalog">
      <div className="toolbar">
        <div className="field grow">
          <label htmlFor="cat-search">Commande, intention ou synonyme</label>
          <input id="cat-search" data-search className="search" type="search" placeholder="port, espace disque, conteneur, npm…   ( / )" autoComplete="off"
            value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') setQuery(''); }} />
        </div>
        <div className="field">
          <label htmlFor="cat-domain">Domaine</label>
          <select id="cat-domain" value={domain} onChange={event => setDomain(event.target.value)}>
            <option value="">Tous les domaines</option>
            {domains.map(item => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="cat-risk">Effet</label>
          <select id="cat-risk" value={risk} onChange={event => setRisk(event.target.value as Risk | '')}>
            <option value="">Tous</option>
            {(Object.keys(RISK_LABELS) as Risk[]).map(item => <option key={item} value={item}>{RISK_LABELS[item]}</option>)}
          </select>
        </div>
        <label className="check">
          <input type="checkbox" checked={favoritesOnly} onChange={event => setFavoritesOnly(event.target.checked)} /> Favoris uniquement
        </label>
      </div>

      <div className="split">
        <div className="table-pane">
          <p className="d count" role="status">{filtered.length} commande{filtered.length > 1 ? 's' : ''}</p>
          {filtered.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr><th scope="col">Domaine</th><th scope="col">Intention / commande</th><th scope="col"><span className="sr-only">Favori</span>★</th></tr>
                </thead>
                <tbody>
                  {filtered.map(command => {
                    const current = command.id === selected?.id;
                    return (
                      <tr key={command.id} className={current ? 'selected' : undefined}>
                        <td className="dom-cell">{command.domain}</td>
                        <td>
                          <button type="button" className="row-open" aria-current={current || undefined} onClick={() => select(command.id)}>
                            {command.title}
                          </button>
                          <RiskBadges command={command} />
                          <code className="row-command">{displayCommand(command.command)}</code>
                        </td>
                        <td><FavoriteButton command={command} onToggle={() => toggleFavorite(command.id)} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">
              <p>Aucune commande ne correspond. Retirez un filtre ou essayez un synonyme.</p>
              <button type="button" className="more" onClick={() => ui.openEditor({ mode: 'create', draft: { title: query.trim(), domain } })}>Ajouter une commande</button>
            </div>
          )}
        </div>
        <div className="detail-pane" ref={detailRef}>
          {selected ? <CommandDetail key={selected.id} command={selected} idPrefix="cat" /> : <p className="d empty">Aucune fiche sélectionnée.</p>}
        </div>
      </div>
    </div>
  );
}
