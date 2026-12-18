import type { ResolvedCommand } from '../domain/types';
import type { Notifications } from '../store/notifications';
import { copyText } from './clipboard';

export type ActionContext = Notifications;

/**
 * Action applicable à une commande complétée.
 * Point d'extension : une future action « Envoyer au terminal » s'ajoute ici
 * (pont local, extension ou export pour fzf) sans modifier les vues.
 */
export interface CommandAction {
  id: string;
  label: string;
  /** L'action principale est déclenchée par le clic direct sur une ligne. */
  primary?: boolean;
  isAvailable?(command: ResolvedCommand): boolean;
  run(text: string, command: ResolvedCommand, context: ActionContext): Promise<void>;
}

const copyAction: CommandAction = {
  id: 'copy',
  label: 'Copier',
  primary: true,
  async run(text, _command, context) {
    if (await copyText(text)) context.notify(`Copié : ${text}`);
    else context.showManualCopy(text);
  },
};

const actions: CommandAction[] = [copyAction];

export function registerAction(action: CommandAction): void {
  if (!actions.some(existing => existing.id === action.id)) actions.push(action);
}

export function actionsFor(command: ResolvedCommand): CommandAction[] {
  return actions.filter(action => action.isAvailable?.(command) ?? true);
}

export function primaryAction(command: ResolvedCommand): CommandAction {
  return actionsFor(command).find(action => action.primary) ?? copyAction;
}
