import type { ComponentType } from 'react';
import { CatalogView } from './catalog/CatalogView';
import { FavoritesView } from './favorites/FavoritesView';
import { PaletteView } from './palette/PaletteView';

/**
 * Onglets de l'application. Ajouter une vue = ajouter une entrée.
 * Prévu : { id: 'assistant', label: 'Assistant', … } et { id: 'recettes', label: 'Recettes', … }.
 */
export interface ViewDefinition {
  /** Segment d'URL : #/<id> */
  id: string;
  label: string;
  Component: ComponentType;
}

export const views: ViewDefinition[] = [
  { id: 'favoris', label: 'Favoris', Component: FavoritesView },
  { id: 'catalogue', label: 'Catalogue', Component: CatalogView },
  { id: 'palette', label: 'Palette', Component: PaletteView },
];

export const defaultViewId = views[0].id;
