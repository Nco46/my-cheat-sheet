import { useEffect, useRef, useState } from 'react';
import { CommandDetail } from '../../components/CommandDetail';
import { searchCommands } from '../../domain/search';
import { displayCommand } from '../../domain/variables';
import { useCheatSheet } from '../../store/CheatSheetStore';

/** Palette : recherche par intention au clavier. ↑↓ choisir, Entrée ouvrir la fiche, Échap effacer. */
export function PaletteView() {
  const { commands } = useCheatSheet();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listbox = useRef<HTMLUListElement>(null);

  // Sans recherche : favoris d'abord, pour un accès immédiat.
  const results = query.trim()
    ? searchCommands(commands, query)
    : [...commands.filter(command => command.favorite), ...commands.filter(command => !command.favorite)];
  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));
  const activeCommand = results[activeIndex];
  const opened = results.find(command => command.id === openedId) ?? commands.find(command => command.id === openedId);

  useEffect(() => {
    input.current?.focus();
  }, []);

  useEffect(() => {
    listbox.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, query]);

  const open = (index: number) => {
    const command = results[index];
    if (!command) return;
    setActive(index);
    setOpenedId(command.id);
    setFocusRequest(value => value + 1);
  };

  return (
    <div className="w palette">
      <div className="launcher">
        <div className="launcher-search">
          <label htmlFor="pal-search">Que voulez-vous faire ?</label>
          <input
            ref={input}
            id="pal-search"
            data-search
            className="search"
            type="search"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="pal-list"
            aria-autocomplete="list"
            aria-activedescendant={activeCommand ? `pal-opt-${activeCommand.id}` : undefined}
            aria-describedby="pal-help"
            placeholder="qui utilise un port, espace disque, logs conteneur…"
            autoComplete="off"
            value={query}
            onChange={event => { setQuery(event.target.value); setActive(0); }}
            onKeyDown={event => {
              if (event.altKey || event.ctrlKey || event.metaKey) return;
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                if (!results.length) return;
                const step = event.key === 'ArrowDown' ? 1 : -1;
                setActive((activeIndex + step + results.length) % results.length);
              } else if (event.key === 'Enter') {
                event.preventDefault();
                open(activeIndex);
              } else if (event.key === 'Escape') {
                setQuery('');
                setActive(0);
              }
            }}
          />
          <p id="pal-help" className="key-hint">
            <kbd>↑</kbd> <kbd>↓</kbd> choisir · <kbd>Entrée</kbd> ouvrir puis <kbd>Entrée</kbd> copier · <kbd>Échap</kbd> effacer
          </p>
        </div>
        <ul id="pal-list" ref={listbox} className="palette-list" role="listbox" aria-label="Commandes">
          {results.map((command, index) => (
            <li
              key={command.id}
              id={`pal-opt-${command.id}`}
              role="option"
              aria-selected={index === activeIndex}
              className={`palette-option${command.id === openedId ? ' opened' : ''}`}
              onMouseDown={event => event.preventDefault()}
              onClick={() => open(index)}
            >
              <span className="option-title">
                <span>{command.favorite && <><span aria-hidden="true">★ </span><span className="sr-only">Favori : </span></>}{command.title}</span>
                <span className="d">{command.domain}</span>
              </span>
              <code>{displayCommand(command.command)}</code>
            </li>
          ))}
        </ul>
        {!results.length && <p className="empty">Aucune commande. Essayez « port », « disque », « conteneur » ou « npm ».</p>}
        <p className="palette-count" role="status">{results.length} commande{results.length > 1 ? 's' : ''}</p>
      </div>
      <div className="detail-pane">
        {opened ? (
          <CommandDetail key={opened.id} command={opened} idPrefix="pal" focusRequest={focusRequest} />
        ) : (
          <div className="detail placeholder">
            <h2>Ouvrir une fiche</h2>
            <p className="d">Tapez une intention, choisissez avec les flèches puis Entrée. Rien n’est exécuté : la commande est seulement copiée.</p>
          </div>
        )}
      </div>
    </div>
  );
}
