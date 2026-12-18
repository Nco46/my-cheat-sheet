import { useState, type FormEvent, type ReactElement } from 'react';
import type { EditorRequest } from '../app/AppUi';
import { commandIdFor, uniqueId } from '../domain/ids';
import { commandInputSchema, toCommand } from '../domain/schema';
import { RISK_LABELS, type Command, type Risk } from '../domain/types';
import { extractVariables } from '../domain/variables';
import { useCheatSheet } from '../store/CheatSheetStore';
import { useNotifications } from '../store/notifications';
import { Modal } from './Modal';

interface FormState {
  domain: string;
  title: string;
  command: string;
  description: string;
  usage: string;
  warning: string;
  aliases: string;
  tags: string;
  risk: Risk;
  sudo: boolean;
  favorite: boolean;
}

type FieldErrors = Partial<Record<keyof FormState, string>>;

function initialState(request: EditorRequest): FormState {
  const source: Partial<Command> = request.mode === 'create' ? (request.draft ?? {}) : request.command;
  return {
    domain: source.domain ?? '',
    title: request.mode === 'duplicate' ? `${source.title} (copie)` : (source.title ?? ''),
    command: source.command ?? '',
    description: source.description ?? '',
    usage: source.usage ?? '',
    warning: source.warning ?? '',
    aliases: (source.aliases ?? []).join(', '),
    tags: (source.tags ?? []).join(', '),
    risk: source.risk ?? 'read',
    sudo: source.sudo ?? false,
    favorite: request.mode === 'create' ? true : (source.favorite ?? false),
  };
}

const TITLES = { create: 'Ajouter une commande', edit: 'Modifier la commande', duplicate: 'Dupliquer la commande' } as const;

export function CommandEditor({ request, onClose }: { request: EditorRequest; onClose(): void }) {
  const store = useCheatSheet();
  const { notify } = useNotifications();
  const [form, setForm] = useState(() => initialState(request));
  const [errors, setErrors] = useState<FieldErrors>({});
  const variables = extractVariables(form.command);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(current => ({ ...current, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = commandInputSchema.safeParse({ ...form });
    if (!result.success) {
      const next: FieldErrors = {};
      for (const issue of result.error.issues) next[issue.path[0] as keyof FormState] ??= issue.message;
      setErrors(next);
      const first = Object.keys(next)[0];
      if (first) document.getElementById(`edit-${first}`)?.focus();
      return;
    }
    const parsed = toCommand(result.data);
    const taken = new Set([...store.base.map(command => command.id), ...store.commands.map(command => command.id)]);
    const id = request.mode === 'edit' ? request.command.id : uniqueId(commandIdFor(parsed.domain, parsed.title), taken);
    const details = request.mode === 'create' ? {} : request.command.details;
    store.saveCommand({ ...parsed, id, details });
    notify(request.mode === 'edit' ? `Modifiée : ${parsed.title}` : `Ajoutée : ${parsed.title}`);
    onClose();
  };

  const field = (key: keyof FormState, label: string, input: ReactElement, hint?: string) => (
    <div className={`field${errors[key] ? ' has-error' : ''}`}>
      <label htmlFor={`edit-${key}`}>{label}</label>
      {input}
      {hint && <p className="d" id={`edit-${key}-hint`}>{hint}</p>}
      {errors[key] && <p className="error" id={`edit-${key}-error`}>{errors[key]}</p>}
    </div>
  );
  const describedBy = (key: keyof FormState, hint = false) =>
    [hint ? `edit-${key}-hint` : '', errors[key] ? `edit-${key}-error` : ''].filter(Boolean).join(' ') || undefined;

  return (
    <Modal title={TITLES[request.mode]} onClose={onClose} wide>
      <form className="editor" onSubmit={submit} noValidate>
        <div className="form-grid">
          {field('domain', 'Domaine', (
            <>
              <input id="edit-domain" list="edit-domains" value={form.domain} onChange={event => set('domain', event.target.value)}
                required aria-invalid={!!errors.domain || undefined} aria-describedby={describedBy('domain')} data-autofocus={!form.domain || undefined} />
              <datalist id="edit-domains">{store.domains.map(domain => <option key={domain} value={domain} />)}</datalist>
            </>
          ))}
          {field('title', 'Intention (titre)', (
            <input id="edit-title" value={form.title} onChange={event => set('title', event.target.value)} required
              aria-invalid={!!errors.title || undefined} aria-describedby={describedBy('title')} placeholder="Ex. Qui écoute sur un port" />
          ))}
          <div className="full">
            {field('command', 'Commande', (
              <input id="edit-command" className="mono" value={form.command} onChange={event => set('command', event.target.value)} required spellCheck={false}
                aria-invalid={!!errors.command || undefined} aria-describedby={describedBy('command', true)} placeholder="ss -tulpn | grep :{port:8080}"
                data-autofocus={(form.domain && !form.command) || undefined} />
            ), variables.length
              ? `Variables : ${variables.map(variable => variable.defaultValue ? `${variable.name} (${variable.defaultValue})` : variable.name).join(', ')}`
              : 'Variables : {nom} ou {nom:valeur par défaut}. ${VAR} reste une variable shell.')}
          </div>
          <div className="full">{field('description', 'Ce que fait la commande', <input id="edit-description" value={form.description} onChange={event => set('description', event.target.value)} />)}</div>
          <div className="full">{field('usage', 'Utilisation (facultatif)', <input id="edit-usage" value={form.usage} onChange={event => set('usage', event.target.value)} />)}</div>
          <div className="full">{field('warning', 'Précaution (facultatif)', <input id="edit-warning" value={form.warning} onChange={event => set('warning', event.target.value)} />)}</div>
          {field('aliases', 'Synonymes de recherche', (
            <input id="edit-aliases" value={form.aliases} onChange={event => set('aliases', event.target.value)} aria-describedby={describedBy('aliases', true)} />
          ), 'Séparés par des virgules.')}
          {field('tags', 'Étiquettes', (
            <input id="edit-tags" value={form.tags} onChange={event => set('tags', event.target.value)} aria-describedby={describedBy('tags', true)} />
          ), 'Séparées par des virgules.')}
          {field('risk', 'Effet', (
            <select id="edit-risk" value={form.risk} onChange={event => set('risk', event.target.value as Risk)} aria-describedby={describedBy('risk', true)}>
              {(Object.keys(RISK_LABELS) as Risk[]).map(risk => <option key={risk} value={risk}>{RISK_LABELS[risk]}</option>)}
            </select>
          ), 'Destructif : la copie demande une confirmation.')}
          <div className="field checks">
            <label className="check"><input type="checkbox" checked={form.sudo} onChange={event => set('sudo', event.target.checked)} /> Nécessite sudo</label>
            <label className="check"><input type="checkbox" checked={form.favorite} onChange={event => set('favorite', event.target.checked)} /> Favori (affiché sur l’accueil)</label>
          </div>
        </div>
        <p className="d">Enregistré dans ce navigateur. Exportez en YAML pour l’ajouter au fichier data/commands.yaml.</p>
        <div className="actions">
          <button type="submit" className="primary">{request.mode === 'edit' ? 'Enregistrer' : 'Ajouter'}</button>
          <button type="button" onClick={onClose}>Annuler</button>
        </div>
      </form>
    </Modal>
  );
}
