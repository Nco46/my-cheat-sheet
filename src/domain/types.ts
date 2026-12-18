export type Risk = 'read' | 'change' | 'danger';

export interface Command {
  id: string;
  domain: string;
  title: string;
  command: string;
  description?: string;
  usage?: string;
  warning?: string;
  aliases: string[];
  tags: string[];
  favorite: boolean;
  risk: Risk;
  sudo: boolean;
  /** Contenu du niveau 2 : structure libre, rendue par details/registry. */
  details: Record<string, unknown>;
}

export type CommandOrigin = 'base' | 'modified' | 'user';

/** Commande telle qu'affichée : données fusionnées + provenance et favori résolu. */
export interface ResolvedCommand extends Command {
  origin: CommandOrigin;
}

export interface CommandDocument {
  version: 1;
  commands: Command[];
}

export interface UserLayer {
  version: 1;
  /** Commandes ajoutées, ou versions modifiées de commandes de base (même id). */
  commands: Command[];
  /** Commandes de base masquées par l'utilisateur. */
  hidden: string[];
  /** Choix de favoris de l'utilisateur ; prioritaire sur Command.favorite. */
  favorites: Record<string, boolean>;
}

export const RISK_LABELS: Record<Risk, string> = {
  read: 'Lecture',
  change: 'Modifie',
  danger: 'Destructif',
};

export const emptyUserLayer = (): UserLayer => ({ version: 1, commands: [], hidden: [], favorites: {} });
