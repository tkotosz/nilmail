import { useEffect, useMemo, useState } from 'react';
import { DeckApp, type Feed, type PileCount } from '@tkotosz/deck-kit';
import { actionDone, applySteps, coversSender, stepsFor, undoSteps } from '../core/actions.ts';
import { countFromLabel, pileCount, pileSearch, swipeOf } from '../core/pile.ts';
import { findFromSender, loadCards } from '../core/deck.ts';
import { applyChanges } from '../core/gmail.ts';
import { withCurrentLabels } from '../core/settings.ts';
import type { GmailStep, MailCard, PileFilters, Swipe } from '../core/types.ts';
import { displaySwipe } from './components/PilePages.tsx';
import { MailCardView } from './components/MailCardView.tsx';
import { ReadView } from './components/ReadView.tsx';
import { SettingsForm } from './components/SettingsForm.tsx';
import { problemText, type LabelCounts, type WebGmail } from './gmail-http.ts';
import { SessionError } from './session.ts';
import { sendUnsubscribe, unsubscribeDone } from './unsubscribe.ts';
import { loadSettings, saveSettings } from './storage.ts';
import { appVersion } from './version.ts';

const numbers = new Intl.NumberFormat('en-US');
const conversations = (count: number) => (count === 1 ? 'one conversation' : `${count} conversations`);

export function Sorter({
  gmail,
  email,
  onSignOut,
  onSessionLost,
}: {
  gmail: WebGmail;
  email: string;
  onSignOut(): void;
  onSessionLost(): void;
}) {
  const [settings, setSettings] = useState(loadSettings);
  // Saved piles keep label names, which Gmail search needs; take the current ones, as a label may have been renamed.
  useEffect(() => {
    gmail.userLabels().then(
      known => setSettings(current => withCurrentLabels(current, known)),
      () => undefined,
    );
  }, [gmail]);

  const feed = useMemo<Feed<MailCard, GmailStep, Swipe, PileFilters>>(
    () => ({
      id: card => card.threadId,
      key: filters => JSON.stringify(pileSearch(filters)),
      load: (filters, seen) => loadCards(gmail, pileSearch(filters), seen),
      counts(piles) {
        const result = new Map<string, Promise<PileCount>>();
        const labelNumbers = new Map<string, Promise<LabelCounts>>();
        const numbersOf = (labelId: string) => {
          if (!labelNumbers.has(labelId)) labelNumbers.set(labelId, gmail.labelCounts(labelId));
          return labelNumbers.get(labelId)!;
        };
        for (const item of piles) {
          const exact = pileCount(item.filters);
          const counting: Promise<PileCount> = exact
            ? numbersOf(exact.labelId).then(found => ({ value: countFromLabel(found, exact.read), estimate: false }))
            : gmail.estimateThreads(pileSearch(item.filters)).then(value => ({ value, estimate: true }));

          result.set(item.id, counting);
        }
        return result;
      },
      display: displaySwipe,
      plan(swipe, card) {
        const steps = stepsFor(swipe, card);
        return { steps, undo: undoSteps(steps, card) };
      },
      apply: writes =>
        applyChanges(
          gmail,
          writes.map(({ card, steps }) => ({ threadId: card.threadId, steps })),
        ),
      problem: problemText,
      onError(error) {
        if (error instanceof SessionError && error.code === 'signed-out') {
          onSessionLost();
          return true;
        }
        return false;
      },
      beforeDecision(swipe, card, notify) {
        if (swipe.actions.some(a => a.id === 'unsubscribe') && card.unsubscribe)
          sendUnsubscribe(card.unsubscribe).catch(() =>
            notify('The unsubscribe request did not reach the sender. Check your connection.'),
          );
      },
      done: (swipe, card) =>
        swipe.actions.some(a => a.id === 'unsubscribe') && card.unsubscribe
          ? unsubscribeDone[card.unsubscribe.kind]
          : actionDone(swipe),
      group(swipe, card, filters) {
        if (!swipe.allFromSender || !coversSender(swipe)) return;
        return {
          find: async () => (await findFromSender(gmail, pileSearch(filters), card)).others,
          pending: ': finding all from the sender…',
          failure: 'The sender’s other conversations could not be found. ',
          summary: n => `: ${conversations(n)}`,
        };
      },
      partialFailure: n => `${conversations(n)} could not be changed. `,
      detail: {
        opens: swipe => swipe.actions.some(a => a.id === 'read'),
        update(card) {
          const steps = stepsFor(swipeOf('read'), card);
          if (steps.length) return { steps, updated: applySteps(card, steps) };
        },
        render: (card, close, decide) => (
          <ReadView
            card={card}
            gmail={gmail}
            email={email}
            loadImages={settings.loadImages}
            onClose={close}
            onAction={action => decide(swipeOf(action))}
          />
        ),
      },
    }),
    [gmail, email, onSessionLost, settings.loadImages],
  );
  return (
    <DeckApp
      feed={feed}
      piles={settings.piles}
      brand={{ name: 'nilmail', icon: '/icon.svg', version: appVersion, guideKey: 'nilmail.guide.seen' }}
      installable
      loading="Loading your inbox…"
      guideIntro="Swipe a card to do something with it in Gmail."
      estimateTitle={value => `About ${numbers.format(value)} (Gmail's estimate)`}
      empty={(pile, count) =>
        count && !count.estimate && count.value > 0
          ? `${count.value === 1 ? 'One skipped conversation still belongs' : numbers.format(count.value) + ' skipped conversations still belong'} in ${pile.name}.`
          : `You emptied ${pile.name}. Nice work.`
      }
      renderCard={card => <MailCardView card={card} />}
      renderSettings={({ onClose, onGuide, notifyError }) => (
        <SettingsForm
          settings={settings}
          email={email}
          gmail={gmail}
          onSignOut={onSignOut}
          onClose={onClose}
          onGuide={onGuide}
          onChange={changed => {
            setSettings(changed);
            if (!saveSettings(changed)) notifyError('The browser did not let nilmail save the settings.');
          }}
        />
      )}
    />
  );
}
