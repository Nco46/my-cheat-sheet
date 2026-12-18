import { useEffect, useRef, useState } from 'react';
import { actionsFor, primaryAction, type CommandAction } from '../actions/registry';
import type { ResolvedCommand } from '../domain/types';
import { extractVariables, fillCommand, missingVariables } from '../domain/variables';
import { useCheatSheet } from '../store/CheatSheetStore';
import { useNotifications } from '../store/notifications';

interface WorkbenchProps {
  command: ResolvedCommand;
  /** Préfixe unique des id d'éléments (plusieurs plans de travail peuvent coexister). */
  idPrefix: string;
  autoFocus?: boolean;
}

/** Champs de variables + commande complétée + actions (copie, plus tard terminal). */
export function CommandWorkbench({ command, idPrefix, autoFocus }: WorkbenchProps) {
  const { values, setValue } = useCheatSheet();
  const notifications = useNotifications();
  const [armed, setArmed] = useState<string | null>(null);
  const [showMissing, setShowMissing] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const variables = extractVariables(command.command);
  const filled = fillCommand(command.command, values);
  const missing = missingVariables(command.command, values);
  const inputId = (name: string) => `${idPrefix}-var-${name}`;

  useEffect(() => {
    if (!autoFocus) return;
    root.current?.querySelector<HTMLElement>('input, .cp')?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(null), 8000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  const run = async (action: CommandAction) => {
    if (missing.length) {
      setShowMissing(true);
      notifications.notify(`À compléter : ${missing.join(', ')}`);
      document.getElementById(inputId(missing[0]))?.focus();
      return;
    }
    if (command.risk === 'danger' && armed !== action.id) {
      setArmed(action.id);
      return;
    }
    setArmed(null);
    await action.run(filled, command, notifications);
  };

  return (
    <div className="workbench" ref={root}>
      {variables.length > 0 && (
        <div className="vars">
          {variables.map(variable => {
            const invalid = showMissing && missing.includes(variable.name);
            return (
              <label key={variable.name} htmlFor={inputId(variable.name)}>
                {variable.name}
                <input
                  id={inputId(variable.name)}
                  type="text"
                  value={values[variable.name] ?? ''}
                  placeholder={variable.defaultValue || variable.name}
                  aria-invalid={invalid || undefined}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={event => setValue(variable.name, event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Enter') { event.preventDefault(); void run(primaryAction(command)); }
                  }}
                />
              </label>
            );
          })}
        </div>
      )}
      <div className="out">
        <code className="o">{filled}</code>
        {actionsFor(command).map(action => (
          <button key={action.id} type="button" className={`cp${armed === action.id ? ' armed' : ''}`} data-action={action.id} onClick={() => void run(action)}>
            {armed === action.id ? `Confirmer : ${action.label.toLowerCase()}` : action.label}
          </button>
        ))}
      </div>
      {armed && <p className="confirm" role="alert">Commande destructive : relisez-la puis confirmez.</p>}
      {showMissing && missing.length > 0 && <p className="hint">À compléter : {missing.join(', ')}</p>}
    </div>
  );
}
