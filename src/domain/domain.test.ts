import { describe, expect, it } from 'vitest';
import { baseCommands, baseIssues } from '../data/baseCommands';
import { parseCommandText, serializeCommands } from '../io/serialize';
import { commandIdFor, uniqueId } from './ids';
import { commandsForExport, importCommands, previewImport, removeCommand, resetCommand, resolveCommands, setFavorite, upsertCommand } from './merge';
import { parseCommandList } from './schema';
import { searchCommands } from './search';
import { emptyUserLayer, type Command } from './types';
import { displayCommand, extractVariables, fillCommand, missingVariables } from './variables';

const cmd = (overrides: Partial<Command> = {}): Command => ({
  id: 'test.cmd', domain: 'Test', title: 'Commande test', command: 'echo ok',
  aliases: [], tags: [], favorite: false, risk: 'read', sudo: false, details: {}, ...overrides,
});

describe('catalogue de base', () => {
  it('se lit sans erreur avec des identifiants uniques', () => {
    expect(baseIssues).toEqual([]);
    expect(baseCommands).toHaveLength(39);
    expect(new Set(baseCommands.map(command => command.id)).size).toBe(39);
    expect(baseCommands.filter(command => command.favorite)).toHaveLength(20);
  });
});

describe('variables', () => {
  const command = 'docker logs -f --tail {lignes:100} {conteneur} && echo ${HOME} {conteneur}';
  it('extrait les variables uniques, sans les variables shell', () => {
    expect(extractVariables(command)).toEqual([{ name: 'lignes', defaultValue: '100' }, { name: 'conteneur', defaultValue: '' }]);
  });
  it('remplit avec valeur saisie, défaut, sinon laisse visible', () => {
    expect(fillCommand(command, {})).toBe('docker logs -f --tail 100 {conteneur} && echo ${HOME} {conteneur}');
    expect(fillCommand(command, { conteneur: 'web', lignes: '5' })).toBe('docker logs -f --tail 5 web && echo ${HOME} web');
  });
  it('signale les variables sans valeur ni défaut', () => {
    expect(missingVariables(command, {})).toEqual(['conteneur']);
    expect(missingVariables(command, { conteneur: 'web' })).toEqual([]);
    expect(displayCommand('ss | grep :{port:8080}')).toBe('ss | grep :{port}');
  });
  it('ignore les accolades awk', () => {
    expect(extractVariables("awk '{print $1}' f")).toEqual([]);
  });
});

describe('recherche', () => {
  const ids = (query: string) => searchCommands(baseCommands, query).map(command => command.id);
  it('trouve par intention, synonyme et sans accents', () => {
    expect(ids('port')[0]).toBe('reseau.port-ecoute');
    expect(ids('espace disque')).toContain('admin.espace-disque');
    expect(ids('conteneur')).toEqual(expect.arrayContaining(['docker.conteneurs', 'docker.compose-up']));
    expect(ids('ecoute')).toContain('reseau.port-ecoute');
    expect(ids('qui utilise un port')).toContain('reseau.port-ecoute');
    expect(ids('port')).not.toContain('node.npm-audit');
    expect(ids('zzzz')).toEqual([]);
  });
});

describe('fusion base + utilisateur', () => {
  const base = [cmd({ id: 'a', title: 'A', favorite: true }), cmd({ id: 'b', title: 'B' })];

  it('applique modifications, ajouts, masquage et favoris', () => {
    let layer = upsertCommand(emptyUserLayer(), base, cmd({ id: 'a', title: 'A modifiée', favorite: true }));
    layer = upsertCommand(layer, base, cmd({ id: 'c', title: 'C', favorite: true }));
    layer = removeCommand(layer, base, 'b');
    layer = setFavorite(layer, 'a', false);
    const resolved = resolveCommands(base, layer);
    expect(resolved.map(command => [command.id, command.origin, command.favorite])).toEqual([
      ['a', 'modified', false],
      ['c', 'user', true],
    ]);
    expect(layer.hidden).toEqual(['b']);
    expect(resolveCommands(base, resetCommand(layer, 'a'))[0]).toMatchObject({ title: 'A', origin: 'base', favorite: true });
  });

  it("n'enregistre pas de surcouche identique à la base", () => {
    const layer = upsertCommand(emptyUserLayer(), base, cmd({ id: 'b', title: 'B', favorite: true }));
    expect(layer.commands).toEqual([]);
    expect(resolveCommands(base, layer)[1]).toMatchObject({ origin: 'base', favorite: true });
  });

  it('prévisualise et importe en fusion ou remplacement', () => {
    const start = upsertCommand(emptyUserLayer(), base, cmd({ id: 'x', title: 'X' }));
    const incoming = [cmd({ id: 'a', title: 'A', favorite: true }), cmd({ id: 'b', title: 'B2' }), cmd({ id: 'n', title: 'N' })];
    expect(previewImport(resolveCommands(base, start), incoming)).toEqual({ added: ['n'], updated: ['b'], unchanged: ['a'] });
    const merged = resolveCommands(base, importCommands(start, base, incoming, 'merge')).map(command => command.id);
    expect(merged).toEqual(['a', 'b', 'x', 'n']);
    const replaced = resolveCommands(base, importCommands(start, base, incoming, 'replace')).map(command => command.id);
    expect(replaced).toEqual(['a', 'b', 'n']);
  });

  it('exporte « mes » commandes : ajouts, modifications et favoris changés', () => {
    let layer = upsertCommand(emptyUserLayer(), base, cmd({ id: 'n', title: 'N' }));
    layer = setFavorite(layer, 'b', true);
    const mine = commandsForExport(resolveCommands(base, layer), base, 'mine');
    expect(mine.map(command => command.id)).toEqual(['b', 'n']);
    expect(commandsForExport(resolveCommands(base, layer), base, 'all')).toHaveLength(3);
  });
});

describe('import / export YAML et JSON', () => {
  it('fait un aller-retour sans perte en YAML et JSON', () => {
    for (const format of ['yaml', 'json'] as const) {
      const text = serializeCommands(baseCommands, format);
      const parsed = parseCommandText(text, format);
      expect(parsed.errors).toEqual([]);
      expect(parsed.commands).toEqual(baseCommands);
    }
  });

  it('accepte une liste simple, déduit les id et signale les erreurs', () => {
    const parsed = parseCommandText(
      '- domain: Docker\n  title: Images locales\n  command: docker images\n  aliases: images, liste\n- domain: X\n  title: Sans commande\n',
      'yaml',
    );
    expect(parsed.commands).toHaveLength(1);
    expect(parsed.commands[0]).toMatchObject({ id: 'docker.images-locales', aliases: ['images', 'liste'], risk: 'read' });
    expect(parsed.errors).toHaveLength(1);
    expect(parsed.errors[0]).toMatchObject({ index: 1 });
  });

  it('rejette un contenu illisible ou mal formé', () => {
    expect(parseCommandText('{ pas du json', 'json').errors[0].message).toMatch(/JSON illisible/);
    expect(parseCommandList({ foo: 1 }).errors).toHaveLength(1);
  });
});

describe('identifiants', () => {
  it('génère des id lisibles et uniques', () => {
    expect(commandIdFor('Réseau', 'Qui écoute ?')).toBe('reseau.qui-ecoute');
    expect(uniqueId('a', new Set(['a', 'a-2']))).toBe('a-3');
  });
});
