import type { Command, ResolvedCommand, UserLayer } from './types';

const definitionKey = (command: Command): string =>
  JSON.stringify([
    command.domain, command.title, command.command, command.description ?? '', command.usage ?? '',
    command.warning ?? '', command.aliases, command.tags, command.risk, command.sudo, command.details,
  ]);

/** Même définition, favori mis à part (le favori est un choix d'affichage). */
export const sameDefinition = (a: Command, b: Command): boolean => definitionKey(a) === definitionKey(b);

export function resolveCommands(base: readonly Command[], layer: UserLayer): ResolvedCommand[] {
  const overrides = new Map(layer.commands.map(command => [command.id, command]));
  const hidden = new Set(layer.hidden);
  const baseIds = new Set(base.map(command => command.id));
  const resolve = (command: Command, origin: ResolvedCommand['origin']): ResolvedCommand => ({
    ...command,
    favorite: layer.favorites[command.id] ?? command.favorite,
    origin,
  });
  const fromBase = base
    .filter(command => !hidden.has(command.id))
    .map(command => {
      const override = overrides.get(command.id);
      return override ? resolve(override, 'modified') : resolve(command, 'base');
    });
  const added = layer.commands.filter(command => !baseIds.has(command.id)).map(command => resolve(command, 'user'));
  return [...fromBase, ...added];
}

export function stripResolved({ origin: _origin, ...command }: ResolvedCommand): Command {
  return command;
}

export function upsertCommand(layer: UserLayer, base: readonly Command[], command: Command): UserLayer {
  const baseCommand = base.find(item => item.id === command.id);
  const others = layer.commands.filter(item => item.id !== command.id);
  const keepOverride = !baseCommand || !sameDefinition(baseCommand, command);
  return {
    ...layer,
    commands: keepOverride ? [...others, command] : others,
    hidden: layer.hidden.filter(id => id !== command.id),
    favorites: { ...layer.favorites, [command.id]: command.favorite },
  };
}

/** Supprime un ajout, ou masque une commande de base (réversible). */
export function removeCommand(layer: UserLayer, base: readonly Command[], id: string): UserLayer {
  const { [id]: _removed, ...favorites } = layer.favorites;
  const isBase = base.some(command => command.id === id);
  return {
    ...layer,
    commands: layer.commands.filter(command => command.id !== id),
    hidden: isBase && !layer.hidden.includes(id) ? [...layer.hidden, id] : layer.hidden,
    favorites,
  };
}

/** Revient à la version du catalogue de base. */
export function resetCommand(layer: UserLayer, id: string): UserLayer {
  const { [id]: _removed, ...favorites } = layer.favorites;
  return { ...layer, commands: layer.commands.filter(command => command.id !== id), favorites };
}

export function setFavorite(layer: UserLayer, id: string, favorite: boolean): UserLayer {
  return { ...layer, favorites: { ...layer.favorites, [id]: favorite } };
}

export type ImportMode = 'merge' | 'replace';

export interface ImportPreview {
  added: string[];
  updated: string[];
  unchanged: string[];
}

export function previewImport(current: readonly ResolvedCommand[], incoming: readonly Command[]): ImportPreview {
  const byId = new Map(current.map(command => [command.id, command]));
  const preview: ImportPreview = { added: [], updated: [], unchanged: [] };
  for (const command of incoming) {
    const existing = byId.get(command.id);
    if (!existing) preview.added.push(command.id);
    else if (!sameDefinition(existing, command) || existing.favorite !== command.favorite) preview.updated.push(command.id);
    else preview.unchanged.push(command.id);
  }
  return preview;
}

/**
 * merge   : ajoute ou met à jour les commandes importées, garde le reste.
 * replace : remplace tous les ajouts et modifications ; le catalogue de base est conservé.
 */
export function importCommands(layer: UserLayer, base: readonly Command[], incoming: readonly Command[], mode: ImportMode): UserLayer {
  const start: UserLayer = mode === 'replace' ? { version: 1, commands: [], hidden: [], favorites: {} } : layer;
  return incoming.reduce((next, command) => upsertCommand(next, base, command), start);
}

export type ExportScope = 'mine' | 'all';

/** « mine » : ajouts, modifications et changements de favori ; « all » : tout le catalogue visible. */
export function commandsForExport(
  resolved: readonly ResolvedCommand[],
  base: readonly Command[],
  scope: ExportScope,
): Command[] {
  const baseById = new Map(base.map(command => [command.id, command]));
  return resolved
    .filter(command => scope === 'all' || command.origin !== 'base' || baseById.get(command.id)?.favorite !== command.favorite)
    .map(stripResolved);
}
