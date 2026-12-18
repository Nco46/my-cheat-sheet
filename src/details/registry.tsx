import type { ComponentType } from 'react';
import type { ResolvedCommand } from '../domain/types';

/**
 * Section du niveau 2 (dépliage) des fiches Catalogue et Palette.
 * Le contenu définitif sera défini plus tard : chaque nouveau type de contenu
 * (exemples, options, liens, variantes par distribution…) s'enregistre ici.
 */
export interface DetailSection {
  id: string;
  title: string;
  isAvailable(command: ResolvedCommand): boolean;
  Component: ComponentType<{ command: ResolvedCommand }>;
}

function renderValue(value: unknown) {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return <p>{String(value)}</p>;
  if (Array.isArray(value) && value.every(item => typeof item === 'string')) {
    return <ul>{value.map((item, index) => <li key={index}>{item}</li>)}</ul>;
  }
  return <pre>{JSON.stringify(value, null, 2)}</pre>;
}

/** Section générique : affiche les champs libres de `details` du fichier YAML. */
const rawDetails: DetailSection = {
  id: 'details',
  title: 'Informations complémentaires',
  isAvailable: command => Object.keys(command.details).length > 0,
  Component: ({ command }) => (
    <dl className="raw-details">
      {Object.entries(command.details).map(([key, value]) => (
        <div key={key}><dt>{key}</dt><dd>{renderValue(value)}</dd></div>
      ))}
    </dl>
  ),
};

const sections: DetailSection[] = [rawDetails];

export function registerDetailSection(section: DetailSection): void {
  if (!sections.some(existing => existing.id === section.id)) sections.push(section);
}

export function detailSectionsFor(command: ResolvedCommand): DetailSection[] {
  return sections.filter(section => section.isAvailable(command));
}
