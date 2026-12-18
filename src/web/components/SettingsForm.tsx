import { useEffect, useState } from 'react';
import { ExternalLink, Hand, LogOut } from 'lucide-react';
import { restoreSettings } from '../../core/settings.ts';
import type { Settings, GmailLabel, Pile } from '../../core/types.ts';
import { mailEditor, type LabelMaker } from './PilePages.tsx';
import { DeckSettings, Group, SwitchRow } from '@tkotosz/deck-kit';
import { problemText, type WebGmail } from '../gmail-http.ts';

export function SettingsForm({
  settings,
  email,
  gmail,
  onChange,
  onClose,
  onSignOut,
  onGuide,
}: {
  settings: Settings;
  email: string;
  gmail: WebGmail;
  /** Applies and stores changed settings. */
  onChange(settings: Settings): void;
  onClose(): void;
  onSignOut(): void;
  /** Shows the swipe guide over Settings. */
  onGuide(): void;
}) {
  /** The user's labels, or null while they load. */
  const [labels, setLabels] = useState<GmailLabel[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    gmail.userLabels().then(
      found => current && setLabels(found),
      () => {
        if (!current) return;
        setLabels([]);
        setProblem('Your Gmail labels could not be loaded.');
      },
    );
    return () => {
      current = false;
    };
  }, [gmail]);

  const makeLabel: LabelMaker = async name => {
    const known = labels ?? [];
    const existing = known.find(label => label.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;
    try {
      const created = await gmail.createLabel(name);
      setLabels(current => [...(current ?? []), created]);
      setProblem(null);
      return created;
    } catch (error) {
      setProblem(`The label could not be created. ${problemText(error)}`);
      throw error;
    }
  };

  return (
    <DeckSettings<Pile, Settings>
      settings={settings}
      problem={problem}
      onChange={next => onChange(restoreSettings(next))}
      onClose={onClose}
      editor={mailEditor(labels ?? [], makeLabel)}
      extras={(draft, setDraft) => (
        <>
          <Group title="Mail">
            <SwitchRow
              title="Load images in emails automatically"
              value="Loading images lets senders see when you open their email."
              checked={draft.loadImages}
              onChange={checked => setDraft({ ...draft, loadImages: checked })}
            />
            <button type="button" className="row" onClick={onGuide}>
              <Hand size={20} aria-hidden="true" className="row-lead" />
              <span className="row-title">How to sort</span>
            </button>
          </Group>
          <Group title="Account">
            <div className="row">
              <span className="row-text">
                <span className="row-title">Signed in</span>
                <span className="row-value">{email}</span>
              </span>
            </div>
            <button type="button" className="row" onClick={onSignOut}>
              <LogOut size={20} aria-hidden="true" className="row-lead" />
              <span className="row-title">Sign out</span>
            </button>
            <a className="row" href="/privacy" target="_blank" rel="noopener">
              <ExternalLink size={20} aria-hidden="true" className="row-lead" />
              <span className="row-title">Privacy policy</span>
            </a>
          </Group>
        </>
      )}
    />
  );
}
