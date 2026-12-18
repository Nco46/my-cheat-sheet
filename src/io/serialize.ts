import { parse, stringify } from 'yaml';
import { parseCommandList, type ParsedCommands } from '../domain/schema';
import type { Command } from '../domain/types';

export type DataFormat = 'yaml' | 'json';

/** Champs vides ou par défaut omis : fichiers courts et lisibles. */
function compact(command: Command): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: command.id,
    domain: command.domain,
    title: command.title,
    command: command.command,
  };
  if (command.description) out.description = command.description;
  if (command.usage) out.usage = command.usage;
  if (command.warning) out.warning = command.warning;
  if (command.aliases.length) out.aliases = command.aliases;
  if (command.tags.length) out.tags = command.tags;
  if (command.favorite) out.favorite = true;
  out.risk = command.risk;
  if (command.sudo) out.sudo = true;
  if (Object.keys(command.details).length) out.details = command.details;
  return out;
}

export function serializeCommands(commands: readonly Command[], format: DataFormat): string {
  const document = { version: 1, commands: commands.map(compact) };
  if (format === 'json') return `${JSON.stringify(document, null, 2)}\n`;
  return stringify(document, { lineWidth: 0 });
}

export function detectFormat(fileName: string, content: string): DataFormat {
  if (/\.json$/i.test(fileName)) return 'json';
  if (/\.ya?ml$/i.test(fileName)) return 'yaml';
  return /^\s*[[{]/.test(content) ? 'json' : 'yaml';
}

export function parseCommandText(content: string, format: DataFormat): ParsedCommands {
  let data: unknown;
  try {
    data = format === 'json' ? JSON.parse(content) : parse(content);
  } catch (error) {
    const reason = error instanceof Error ? error.message.split('\n')[0] : String(error);
    return { commands: [], errors: [{ index: null, message: `${format === 'json' ? 'JSON' : 'YAML'} illisible : ${reason}` }], warnings: [] };
  }
  return parseCommandList(data);
}
