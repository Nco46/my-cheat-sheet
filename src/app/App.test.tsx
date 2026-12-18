import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { baseCommands } from '../data/baseCommands';
import { USER_KEY } from '../store/storage';
import { CheatSheetProvider } from '../store/CheatSheetStore';
import { NotificationsProvider } from '../store/notifications';
import { App } from './App';

function setup(hash = '') {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(
    <NotificationsProvider>
      <CheatSheetProvider base={baseCommands}>
        <App />
      </CheatSheetProvider>
    </NotificationsProvider>,
  );
  return user;
}

const clipboard = () => navigator.clipboard.readText();

describe('Barre du haut', () => {
  it('bascule le thème et mémorise le choix', async () => {
    const user = setup();
    await user.click(screen.getByRole('button', { name: /thème (clair|sombre)/ }));
    const theme = document.documentElement.dataset.theme;
    expect(['light', 'dark']).toContain(theme);
    expect(localStorage.getItem('cheatsheet.theme.v1')).toBe(theme);
    await user.click(screen.getByRole('button', { name: /thème (clair|sombre)/ }));
    expect(document.documentElement.dataset.theme).not.toBe(theme);
  });

  it('ouvre et ferme l\'aide', async () => {
    const user = setup();
    await user.click(screen.getByRole('button', { name: 'Aide' }));
    expect(screen.getByRole('dialog', { name: 'Aide' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Favoris', () => {  it('affiche une carte par domaine avec les favoris et « Tout voir »', async () => {
    const user = setup();
    const docker = screen.getByRole('region', { name: 'Docker' });
    expect(within(docker).getAllByRole('button', { name: /docker/ })).toHaveLength(4);
    await user.click(within(docker).getByRole('button', { name: 'Tout voir (8)' }));
    expect(within(docker).getByText('docker system prune')).toBeInTheDocument();
  });

  it('copie directement une commande sans variable', async () => {
    const user = setup();
    await user.click(screen.getByRole('button', { name: /docker ps -a/ }));
    expect(await clipboard()).toBe('docker ps -a');
  });

  it('ouvre les variables, exige les valeurs puis copie la commande complétée', async () => {
    const user = setup();
    await user.type(screen.getByRole('searchbox', { name: 'Rechercher une commande' }), 'logs conteneur');
    await user.click(screen.getByRole('button', { name: /docker logs/ }));
    await user.click(screen.getByRole('button', { name: 'Copier' }));
    expect(screen.getByText('À compléter : conteneur', { selector: 'p' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('conteneur'), 'web{Enter}');
    expect(await clipboard()).toBe('docker logs -f --tail 100 web');
    expect(JSON.parse(localStorage.getItem('cheatsheet.values.v1')!)).toEqual({ conteneur: 'web' });
  });

  it('demande une confirmation pour une commande destructive', async () => {
    const user = setup();
    await user.type(screen.getByRole('searchbox'), 'prune');
    await user.click(screen.getByRole('button', { name: /docker system prune/ }));
    await user.click(screen.getByRole('button', { name: 'Copier' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Commande destructive');
    await navigator.clipboard.writeText('rien');
    expect(await clipboard()).toBe('rien');
    await user.click(screen.getByRole('button', { name: 'Confirmer : copier' }));
    expect(await clipboard()).toBe('docker system prune');
  });

  it('bascule un favori et le persiste', async () => {
    const user = setup();
    const card = screen.getByRole('region', { name: 'Docker' });
    await user.click(within(card).getByRole('button', { name: 'Retirer des favoris : Liste des conteneurs' }));
    expect(within(card).queryByText('docker ps -a')).not.toBeInTheDocument();
    await waitFor(() => expect(JSON.parse(localStorage.getItem(USER_KEY)!).favorites).toEqual({ 'docker.conteneurs': false }));
  });

  it('« / » place le focus dans la recherche', async () => {
    const user = setup();
    await user.keyboard('/');
    expect(screen.getByRole('searchbox')).toHaveFocus();
  });
});

describe('Catalogue', () => {
  it('filtre, affiche la fiche niveau 1 puis déplie le niveau 2', async () => {
    const user = setup('#/catalogue');
    await user.type(screen.getByLabelText('Commande, intention ou synonyme'), 'espace disque');
    await user.click(screen.getByRole('button', { name: 'Espace disque par partition' }));
    const detail = screen.getByRole('article', { name: 'Espace disque par partition' });
    expect(within(detail).getByText('df -h')).toBeInTheDocument();
    const toggle = within(detail).getByRole('button', { name: /Plus de détails/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(detail).getByText(/Pas encore de contenu de niveau 2/)).toBeVisible();
  });

  it('masque une commande de base puis la réaffiche', async () => {
    const user = setup('#/catalogue');
    await user.selectOptions(screen.getByLabelText('Domaine'), 'Node.js');
    const detail = screen.getByRole('article');
    await user.click(within(detail).getByRole('button', { name: 'Masquer' }));
    await user.click(within(detail).getByRole('button', { name: 'Confirmer le masquage' }));
    expect(screen.getByText('6 commandes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Importer / exporter' }));
    await user.click(screen.getByRole('button', { name: 'Réafficher les commandes masquées (1)' }));
    await user.keyboard('{Escape}');
    expect(screen.getByText('7 commandes')).toBeInTheDocument();
  });
});

describe('Palette', () => {
  it('se pilote au clavier : flèches, Entrée ouvre, Entrée copie', async () => {
    const user = setup('#/palette');
    const input = screen.getByRole('combobox');
    expect(input).toHaveFocus();
    await user.type(input, 'version');
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('article', { name: 'Versions' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copier' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(await clipboard()).toBe('node -v && npm -v');
  });

  it('ArrowDown change la sélection', async () => {
    const user = setup('#/palette');
    await user.type(screen.getByRole('combobox'), 'port{ArrowDown}');
    const options = screen.getAllByRole('option');
    expect(options[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-activedescendant', options[1].id);
  });
});

describe('Ajout, import et export', () => {
  it('ajoute une commande via le formulaire et la persiste', async () => {
    const user = setup();
    await user.click(screen.getByRole('button', { name: '+ Ajouter' }));
    const dialog = screen.getByRole('dialog', { name: 'Ajouter une commande' });
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }));
    expect(within(dialog).getByText('domaine requis')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Domaine'), 'Git');
    await user.type(within(dialog).getByLabelText('Intention (titre)'), 'Historique compact');
    await user.type(within(dialog).getByLabelText('Commande'), 'git log --oneline -{{n:10}');
    expect(within(dialog).getByText('Variables : n (10)')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Git' })).toHaveTextContent('git log --oneline -{n}');
    await waitFor(() => expect(JSON.parse(localStorage.getItem(USER_KEY)!).commands[0]).toMatchObject({ id: 'git.historique-compact', favorite: true }));
  });

  it('importe un YAML collé avec aperçu', async () => {
    const user = setup('#/catalogue');
    await user.click(screen.getByRole('button', { name: 'Importer / exporter' }));
    const dialog = screen.getByRole('dialog');
    const yaml = 'commands:\n  - domain: Git\n    title: État\n    command: git status\n  - id: docker.prune\n    domain: Docker\n    title: Nettoyer\n    command: docker system prune -f\n    risk: danger\n';
    await user.click(within(dialog).getByLabelText('ou coller le contenu'));
    await user.paste(yaml);
    expect(within(dialog).getByText(/1 nouvelle, 1 mise à jour, 0 identique/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Importer 2 commandes' }));
    await user.keyboard('{Escape}');
    await user.type(screen.getByLabelText('Commande, intention ou synonyme'), 'git');
    expect(screen.getByText('1 commande')).toBeInTheDocument();
  });
});
