import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  commandsForExport, importCommands, previewImport, removeCommand, resetCommand, resolveCommands,
  setFavorite, upsertCommand, type ExportScope, type ImportMode, type ImportPreview,
} from '../domain/merge';
import type { Command, ResolvedCommand, UserLayer } from '../domain/types';
import type { VariableValues } from '../domain/variables';
import { emptyUserLayer } from '../domain/types';
import { loadUserLayer, loadValues, saveUserLayer, saveValues } from './storage';

export interface CheatSheetStore {
  base: readonly Command[];
  commands: ResolvedCommand[];
  domains: string[];
  hiddenCount: number;
  values: VariableValues;
  /** Message si le localStorage est indisponible ou plein. */
  storageError: string | null;
  setValue(name: string, value: string): void;
  toggleFavorite(id: string): void;
  saveCommand(command: Command): void;
  deleteCommand(id: string): void;
  resetCommand(id: string): void;
  unhideAll(): void;
  resetAll(): void;
  previewImport(commands: readonly Command[]): ImportPreview;
  importCommands(commands: readonly Command[], mode: ImportMode): void;
  exportCommands(scope: ExportScope): Command[];
  find(id: string): ResolvedCommand | undefined;
}

const StoreContext = createContext<CheatSheetStore | null>(null);

const STORAGE_ERROR = 'Enregistrement impossible dans ce navigateur (stockage local indisponible ou plein). Exportez vos données pour ne pas les perdre.';

export function CheatSheetProvider({ base, children }: { base: readonly Command[]; children: ReactNode }) {
  const [layer, setLayer] = useState<UserLayer>(loadUserLayer);
  const [values, setValues] = useState<VariableValues>(loadValues);
  const [storageError, setStorageError] = useState<string | null>(null);
  const loaded = useRef({ layer: true, values: true });

  useEffect(() => {
    if (loaded.current.layer) { loaded.current.layer = false; return; }
    setStorageError(saveUserLayer(layer) ? null : STORAGE_ERROR);
  }, [layer]);

  useEffect(() => {
    if (loaded.current.values) { loaded.current.values = false; return; }
    if (!saveValues(values)) setStorageError(STORAGE_ERROR);
  }, [values]);

  const commands = useMemo(() => resolveCommands(base, layer), [base, layer]);
  const domains = useMemo(() => [...new Set(commands.map(command => command.domain))], [commands]);
  const byId = useMemo(() => new Map(commands.map(command => [command.id, command])), [commands]);

  const setValue = useCallback((name: string, value: string) => setValues(current => ({ ...current, [name]: value })), []);

  const store = useMemo<CheatSheetStore>(() => ({
    base,
    commands,
    domains,
    hiddenCount: layer.hidden.length,
    values,
    storageError,
    setValue,
    toggleFavorite: id => setLayer(current => {
      const command = resolveCommands(base, current).find(item => item.id === id);
      return command ? setFavorite(current, id, !command.favorite) : current;
    }),
    saveCommand: command => setLayer(current => upsertCommand(current, base, command)),
    deleteCommand: id => setLayer(current => removeCommand(current, base, id)),
    resetCommand: id => setLayer(current => resetCommand(current, id)),
    unhideAll: () => setLayer(current => ({ ...current, hidden: [] })),
    resetAll: () => { setLayer(emptyUserLayer()); setValues({}); },
    previewImport: incoming => previewImport(commands, incoming),
    importCommands: (incoming, mode) => setLayer(current => importCommands(current, base, incoming, mode)),
    exportCommands: scope => commandsForExport(commands, base, scope),
    find: id => byId.get(id),
  }), [base, commands, domains, layer.hidden.length, values, storageError, setValue, byId]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useCheatSheet(): CheatSheetStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useCheatSheet doit être utilisé dans <CheatSheetProvider>.');
  return store;
}
