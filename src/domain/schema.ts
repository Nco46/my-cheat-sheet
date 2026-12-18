import { z } from 'zod';
import { commandIdFor } from './ids';
import type { Command, UserLayer } from './types';

const text = z.string().trim();
const optionalText = z
  .string()
  .trim()
  .optional()
  .transform(value => value || undefined);
const stringList = z
  .union([z.array(z.union([z.string(), z.number()])), z.string()])
  .optional()
  .transform(value => {
    const items = typeof value === 'string' ? value.split(',') : (value ?? []);
    return items.map(item => String(item).trim()).filter(Boolean);
  });

/** Commande telle qu'écrite dans un fichier YAML/JSON : id et champs secondaires facultatifs. */
export const commandInputSchema = z.object({
  id: optionalText,
  domain: text.min(1, 'domaine requis'),
  title: text.min(1, 'titre requis'),
  command: text.min(1, 'commande requise'),
  description: optionalText,
  usage: optionalText,
  warning: optionalText,
  aliases: stringList,
  tags: stringList,
  favorite: z.boolean().optional().default(false),
  risk: z.enum(['read', 'change', 'danger']).optional().default('read'),
  sudo: z.boolean().optional().default(false),
  details: z.record(z.string(), z.unknown()).nullish().transform(value => value ?? {}),
});

export function toCommand(input: z.output<typeof commandInputSchema>): Command {
  return { ...input, id: input.id ?? commandIdFor(input.domain, input.title) };
}

export interface ParseIssue {
  index: number | null;
  message: string;
}

export interface ParsedCommands {
  commands: Command[];
  errors: ParseIssue[];
  warnings: ParseIssue[];
}

/** Accepte { version, commands: [...] } ou directement une liste de commandes. */
export function parseCommandList(data: unknown): ParsedCommands {
  const errors: ParseIssue[] = [];
  const warnings: ParseIssue[] = [];
  let list: unknown;
  if (Array.isArray(data)) list = data;
  else if (data && typeof data === 'object' && 'commands' in data) {
    const version = (data as { version?: unknown }).version;
    if (version !== undefined && version !== 1) warnings.push({ index: null, message: `Version ${String(version)} inconnue, lecture en version 1.` });
    list = (data as { commands: unknown }).commands;
  }
  if (!Array.isArray(list)) {
    return { commands: [], errors: [{ index: null, message: 'Format attendu : une liste « commands: » ou une liste de commandes.' }], warnings };
  }
  const byId = new Map<string, Command>();
  list.forEach((item, index) => {
    const result = commandInputSchema.safeParse(item);
    if (!result.success) {
      const message = result.error.issues
        .map(issue => `${issue.path.join('.') || 'commande'} : ${issue.message}`)
        .join(' ; ');
      errors.push({ index, message });
      return;
    }
    const command = toCommand(result.data);
    if (byId.has(command.id)) warnings.push({ index, message: `Identifiant « ${command.id} » en double : la dernière occurrence est retenue.` });
    byId.set(command.id, command);
  });
  return { commands: [...byId.values()], errors, warnings };
}

const userLayerSchema = z.object({
  version: z.literal(1).optional(),
  commands: z.array(z.unknown()).optional().default([]),
  hidden: z.array(z.string()).optional().default([]),
  favorites: z.record(z.string(), z.boolean()).optional().default({}),
});

/** Lecture tolérante du localStorage : les entrées invalides sont ignorées, jamais bloquantes. */
export function parseUserLayer(data: unknown): UserLayer {
  const result = userLayerSchema.safeParse(data);
  if (!result.success) return { version: 1, commands: [], hidden: [], favorites: {} };
  return {
    version: 1,
    commands: parseCommandList(result.data.commands).commands,
    hidden: result.data.hidden,
    favorites: result.data.favorites,
  };
}
