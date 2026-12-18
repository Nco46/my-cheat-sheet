# Aide-mémoire de commandes

Application React statique : un seul fichier `dist/index.html`, à ouvrir par double-clic (file://), hors ligne.

| Onglet | Usage |
|---|---|
| **Favoris** (`#/favoris`) | Cartes par domaine, favoris d'abord, recherche instantanée, clic = copie (ou champs à compléter). |
| **Catalogue** (`#/catalogue`) | Tableau filtrable + fiche : niveau 1 visible, niveau 2 dépliable (« Plus de détails »). |
| **Palette** (`#/palette`) | Clavier : taper une intention, ↑↓, Entrée ouvre la fiche, Entrée copie. |

Raccourci `/` : focus sur la recherche de l'onglet courant. Commandes destructives : copie confirmée.

## Commandes npm

```
npm install       # une fois
npm run dev       # développement (http://localhost:5173)
npm test          # tests (vitest)
npm run build     # vérification des types + dist/index.html
```

## Données

- **Catalogue de base** : `data/commands.yaml` (format documenté en tête du fichier), intégré au build.
- **Vos changements** (ajouts, modifications, masquages, favoris, valeurs des variables) : `localStorage` du navigateur, superposés au catalogue de base.
- **Importer / exporter** : YAML ou JSON, fusion ou remplacement avec aperçu. Pour rendre un ajout permanent : exporter en YAML, coller dans `data/commands.yaml`, `npm run build`.
- Variables : `{nom}` ou `{nom:valeur par défaut}` ; `${VAR}` reste une variable shell.

## Architecture

```
data/commands.yaml        catalogue de base
src/domain/               modèle, variables, recherche, validation (zod), fusion base + utilisateur
src/store/                état React, persistance localStorage, notifications / copie manuelle
src/io/                   sérialisation YAML/JSON, téléchargement
src/components/           fiche, plan de travail (variables + actions), éditeur, import/export, modale
src/views/<vue>/          une vue par onglet
src/views/registry.ts     ← liste des onglets
src/details/registry.tsx  ← sections du niveau 2 des fiches
src/actions/registry.ts   ← actions sur une commande (Copier ; plus tard « Envoyer au terminal »)
```

### Points d'extension prévus

- **Assistant diagnostic, Carnet de recettes** : créer `src/views/assistant/AssistantView.tsx`, puis ajouter
  `{ id: 'assistant', label: 'Assistant', Component: AssistantView }` dans `src/views/registry.ts`.
  Les vues réutilisent `useCheatSheet()` (commandes, recherche) et `CommandDetail` / `CommandWorkbench`.
- **Contenu du niveau 2** : `registerDetailSection({ id, title, isAvailable, Component })` ; la donnée vient
  du champ libre `details` de chaque commande. Une section générique l'affiche déjà tel quel.
- **Intégration terminal Linux** : `registerAction({ id: 'terminal', label: 'Terminal', run })`. Le bouton
  apparaît dans toutes les fiches. Le transport (pont local, extension, export JSON lu par `fzf`) reste à choisir.
