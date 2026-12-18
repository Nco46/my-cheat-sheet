import baseYaml from '../../data/commands.yaml?raw';
import { parseCommandText } from '../io/serialize';
import type { Command } from '../domain/types';

/** Catalogue de base, lu depuis data/commands.yaml et intégré au build. */
const parsed = parseCommandText(baseYaml, 'yaml');

export const baseCommands: readonly Command[] = parsed.commands;
export const baseIssues = [...parsed.errors, ...parsed.warnings];
