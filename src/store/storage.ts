import { parseUserLayer } from '../domain/schema';
import { emptyUserLayer, type UserLayer } from '../domain/types';
import type { VariableValues } from '../domain/variables';

export const USER_KEY = 'cheatsheet.user.v1';
export const VALUES_KEY = 'cheatsheet.values.v1';

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readJson(key: string): unknown {
  try {
    const raw = storage()?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): boolean {
  const target = storage();
  if (!target) return false;
  try {
    target.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const loadUserLayer = (): UserLayer => {
  const data = readJson(USER_KEY);
  return data ? parseUserLayer(data) : emptyUserLayer();
};

export const saveUserLayer = (layer: UserLayer): boolean => writeJson(USER_KEY, layer);

export const loadValues = (): VariableValues => {
  const data = readJson(VALUES_KEY);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  return Object.fromEntries(Object.entries(data).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
};

export const saveValues = (values: VariableValues): boolean => writeJson(VALUES_KEY, values);
