import { RISK_LABELS, type ResolvedCommand } from '../domain/types';

/**
 * Badges de risque. Par défaut « Lecture » est omis ; `quiet` ne garde que destructif et sudo
 * (accueil Favoris, pour rester aussi calme que proto_claude).
 */
export function RiskBadges({ command, showRead = false, quiet = false }: { command: ResolvedCommand; showRead?: boolean; quiet?: boolean }) {
  const showRisk = command.risk === 'danger' || (!quiet && (showRead || command.risk !== 'read'));
  return (
    <span className="badges">
      {showRisk && <span className={`badge risk-${command.risk}`}>{RISK_LABELS[command.risk]}</span>}
      {command.sudo && <span className="badge sudo">sudo</span>}
    </span>
  );
}

export function FavoriteButton({ command, onToggle }: { command: ResolvedCommand; onToggle(): void }) {
  const label = `${command.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${command.title}`;
  return (
    <button type="button" className="star" aria-pressed={command.favorite} aria-label={label} title={label} onClick={onToggle}>
      {command.favorite ? '★' : '☆'}
    </button>
  );
}
