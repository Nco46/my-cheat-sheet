import type { Command } from './types';

export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'd', 'l', 'a', 'au', 'aux', 'en', 'et', 'est',
  'qui', 'que', 'quel', 'quelle', 'quels', 'quelles', 'pour', 'sur', 'mon', 'ma', 'mes', 'je', 'comment',
]);

export function tokenize(query: string): string[] {
  return normalize(query).split(' ').filter(token => token && !STOP_WORDS.has(token));
}

interface Indexed {
  title: string;
  aliases: string;
  command: string;
  rest: string;
}

const cache = new WeakMap<Command, Indexed>();

function indexOf(command: Command): Indexed {
  let entry = cache.get(command);
  if (!entry) {
    entry = {
      title: normalize(command.title),
      aliases: normalize(command.aliases.join(' ')),
      command: normalize(command.command),
      rest: normalize([command.domain, command.description ?? '', command.usage ?? '', command.tags.join(' ')].join(' ')),
    };
    cache.set(command, entry);
  }
  return entry;
}

const startsWord = (text: string, token: string) => text.startsWith(token) || text.includes(` ${token}`);

/**
 * Score > 0 si tous les mots correspondent ; titre et synonymes pèsent plus que le reste.
 * Les textes sont comparés en début de mot (« port » ne trouve pas « rapport »), la commande en sous-chaîne.
 */
export function scoreCommand(command: Command, tokens: string[]): number {
  if (!tokens.length) return 1;
  const index = indexOf(command);
  let score = 0;
  for (const token of tokens) {
    let best = 0;
    if (startsWord(index.title, token)) best = Math.max(best, 4);
    if (startsWord(index.aliases, token)) best = Math.max(best, 3);
    if (index.command.includes(token)) best = Math.max(best, index.command.startsWith(token) ? 3 : 2);
    if (startsWord(index.rest, token)) best = Math.max(best, 1);
    if (!best) return 0;
    score += best;
  }
  return score;
}

export function searchCommands<T extends Command>(commands: readonly T[], query: string): T[] {
  const tokens = tokenize(query);
  if (!tokens.length) return [...commands];
  return commands
    .map((command, order) => ({ command, order, score: scoreCommand(command, tokens) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(entry => entry.command);
}
