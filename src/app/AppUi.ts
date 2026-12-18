import { createContext, useContext } from 'react';
import type { Command } from '../domain/types';

export type EditorRequest =
  | { mode: 'create'; draft?: Partial<Command> }
  | { mode: 'edit'; command: Command }
  | { mode: 'duplicate'; command: Command };

export interface AppUi {
  openEditor(request: EditorRequest): void;
  openData(): void;
}

export const AppUiContext = createContext<AppUi | null>(null);

export function useAppUi(): AppUi {
  const context = useContext(AppUiContext);
  if (!context) throw new Error('useAppUi doit être utilisé dans <App>.');
  return context;
}
