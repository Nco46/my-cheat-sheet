import { normalize } from './search';

export function slugify(value: string): string {
  return normalize(value).replace(/\s+/g, '-').replace(/^-+|-+$/g, '') || 'commande';
}

export function commandIdFor(domain: string, title: string): string {
  return `${slugify(domain)}.${slugify(title)}`;
}

export function uniqueId(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  let index = 2;
  while (taken.has(`${base}-${index}`)) index += 1;
  return `${base}-${index}`;
}
