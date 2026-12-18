/**
 * Variables de commande : {nom} ou {nom:valeur par défaut}.
 * ${VAR} n'est pas une variable de l'aide-mémoire : il reste une variable shell.
 */
const VARIABLE = /(?<!\$)\{([\p{L}\p{N}_-]+)(?::([^{}]*))?\}/gu;

export interface Variable {
  name: string;
  defaultValue: string;
}

export function extractVariables(command: string): Variable[] {
  const seen = new Set<string>();
  const variables: Variable[] = [];
  for (const match of command.matchAll(VARIABLE)) {
    const name = match[1];
    if (seen.has(name)) continue;
    seen.add(name);
    variables.push({ name, defaultValue: match[2] ?? '' });
  }
  return variables;
}

export type VariableValues = Record<string, string>;

/** Remplace chaque variable par la valeur saisie, sinon sa valeur par défaut, sinon la laisse visible. */
export function fillCommand(command: string, values: VariableValues): string {
  return command.replace(VARIABLE, (_match, name: string, fallback?: string) => values[name] || fallback || `{${name}}`);
}

/** Forme affichée dans les listes : {nom} sans la valeur par défaut. */
export function displayCommand(command: string): string {
  return command.replace(VARIABLE, (_match, name: string) => `{${name}}`);
}

export function missingVariables(command: string, values: VariableValues): string[] {
  return extractVariables(command)
    .filter(variable => !values[variable.name] && !variable.defaultValue)
    .map(variable => variable.name);
}
