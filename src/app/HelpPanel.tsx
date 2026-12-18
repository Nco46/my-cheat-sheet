import { Modal } from '../components/Modal';

export function HelpPanel({ onClose }: { onClose(): void }) {
  return (
    <Modal title="Aide" onClose={onClose} wide>
      <div className="help">
        <h3>À quoi sert l'outil</h3>
        <p>Un aide-mémoire de commandes (Linux, admin, réseau, Docker, Node.js…) à copier en un clic. Il fonctionne hors ligne, sans serveur.</p>

        <h3>Les vues</h3>
        <ul>
          <li><strong>Favoris</strong> : vos commandes essentielles, un clic copie.</li>
          <li><strong>Catalogue</strong> : toutes les commandes par domaine, avec détail à droite.</li>
          <li><strong>Palette</strong> : recherche au clavier ; <kbd>↑</kbd> <kbd>↓</kbd> pour choisir, <kbd>Entrée</kbd> pour ouvrir, puis <kbd>Entrée</kbd> pour copier.</li>
        </ul>

        <h3>Commandes</h3>
        <ul>
          <li>Les variables <code>{'{nom:défaut}'}</code> se remplissent avant la copie ; leurs valeurs sont mémorisées.</li>
          <li>Les commandes dangereuses demandent une seconde confirmation.</li>
          <li>« Plus de détails » (▸) déplie le second niveau.</li>
          <li>« + Ajouter » crée une commande ; ★ la met en favori.</li>
        </ul>

        <h3>Raccourcis</h3>
        <ul>
          <li><kbd>/</kbd> : place le curseur dans la recherche.</li>
          <li><kbd>Échap</kbd> : ferme une fenêtre.</li>
        </ul>

        <h3>Données</h3>
        <ul>
          <li>Enregistrées dans le localStorage de ce navigateur (propres à chaque navigateur).</li>
          <li>« Importer / exporter » : fichiers YAML ou JSON. Le catalogue de base se modifie aussi dans <code>data/commands.yaml</code>, puis <code>npm run build</code>.</li>
          <li>Le thème clair/sombre suit le système jusqu'à votre premier choix avec le bouton ☀/☾.</li>
        </ul>
      </div>
    </Modal>
  );
}
