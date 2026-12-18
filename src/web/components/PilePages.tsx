import { useState } from 'react';
import { Plus, Tag } from 'lucide-react';
import { actionLabels, actionVerb, coversSender, mainAction } from '../../core/actions.ts';
import { categoryNames, moreFiltersSummary, pileSummary, newPile } from '../../core/pile.ts';
import {
  gestureActionIds,
  standaloneActionIds,
  type Action,
  type Direction,
  type GmailLabel,
  type Pile,
  type PileFilters,
  type Swipe,
} from '../../core/types.ts';
import { actionUi } from '../action-ui.ts';
import { type Editor, CheckRow, FieldRow, Group, NavRow, RowIcon, SelectRow, SwitchRow } from '@tkotosz/deck-kit';
/** Finds the label of that name (ignoring case, as Gmail does), creating it in Gmail when there is none. */
export type LabelMaker = (name: string) => Promise<GmailLabel>;

const names = (labels: GmailLabel[]) => labels.map(label => label.name).join(', ') || 'None';

/** What a swipe does, in words, such as "Mark read, archive" or "Done · Add Later, archive" when it has a name. */
function swipeText(chosen: Swipe): string {
  const parts = chosen.actions.map(action => {
    if (action.id === 'addLabel' && action.label) return `add ${action.label.name}`;
    if (action.id === 'removeLabel' && action.label) return `remove ${action.label.name}`;
    return actionLabels[action.id].verb.toLowerCase();
  });
  if (chosen.allFromSender && coversSender(chosen)) parts.push('all from the sender');
  const text = parts.join(', ');
  const actions = text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Nothing yet';
  return chosen.name.trim() ? `${chosen.name.trim()} · ${actions}` : actions;
}

/** Labels the pile or swipe has chosen that Gmail's list lacks, such as one named but not created yet, come first. */
const withChosen = (known: GmailLabel[], chosen: GmailLabel[]) => [
  ...chosen.filter(label => !known.some(item => item.id === label.id)),
  ...known,
];

/** A row to name a new label, created in Gmail at once; an existing label of that name is used instead. */
function NewLabelRow({ makeLabel, onAdd }: { makeLabel: LabelMaker; onAdd(label: GmailLabel): void }) {
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const add = () => {
    const trimmed = name.trim();
    if (!trimmed || adding) return;
    setAdding(true);
    makeLabel(trimmed).then(
      label => {
        onAdd(label);
        setName('');
        setAdding(false);
      },
      () => setAdding(false),
    );
  };
  return (
    <div className="row inline-field new-label-row">
      <input
        type="text"
        aria-label="New label"
        placeholder="New label, such as Later"
        value={name}
        onChange={event => setName(event.target.value)}
        onKeyDown={event => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          add();
        }}
      />
      <button type="button" className="button text" onClick={add} disabled={!name.trim() || adding}>
        <Plus size={18} aria-hidden="true" /> {adding ? 'Adding…' : 'Add'}
      </button>
    </div>
  );
}

/** Checkboxes for every label, and a row to name a new one. */
function LabelChecklist({
  known,
  chosen,
  makeLabel,
  onChange,
}: {
  known: GmailLabel[];
  chosen: GmailLabel[];
  /** Given when new labels may be named here. */
  makeLabel?: LabelMaker;
  onChange(labels: GmailLabel[]): void;
}) {
  const all = withChosen(known, chosen);
  return (
    <>
      {all.map(label => (
        <CheckRow
          key={label.id}
          icon={
            <RowIcon>
              <Tag size={18} />
            </RowIcon>
          }
          title={label.name}
          checked={chosen.some(item => item.id === label.id)}
          onChange={checked => onChange(checked ? [...chosen, label] : chosen.filter(item => item.id !== label.id))}
        />
      ))}
      {makeLabel && (
        <NewLabelRow
          makeLabel={makeLabel}
          onAdd={label => onChange(chosen.some(item => item.id === label.id) ? chosen : [...chosen, label])}
        />
      )}
      {!all.length && !makeLabel && (
        <div className="row">
          <span className="row-value">You have no labels yet.</span>
        </div>
      )}
    </>
  );
}

/** Whether two actions are the same: the same kind, and for label actions the same label. */
const sameAction = (a: Action, b: Action) => a.id === b.id && a.label?.id === b.label?.id;

/** The labels for an Add label or Remove label action; Add label can also name a new one, created in Gmail at once. */
function LabelPickPage({
  pile,
  direction,
  action,
  known,
  makeLabel,
  add,
}: {
  pile: Pile;
  direction: Direction;
  action: 'addLabel' | 'removeLabel';
  known: GmailLabel[];
  makeLabel: LabelMaker;
  add(action: Action): void;
}) {
  const current = pile.swipes[direction];
  const pick = (label: GmailLabel) => {
    if (!current.actions.some(item => sameAction(item, { id: action, label }))) add({ id: action, label });
  };
  // A pile's own labels come first in Remove label, as removing one is how mail leaves the pile.
  const labels =
    action === 'removeLabel'
      ? [...pile.filters.hasLabels, ...known.filter(label => !pile.filters.hasLabels.some(own => own.id === label.id))]
      : known;
  return (
    <>
      <Group>
        {labels.map(label => {
          const done = current.actions.some(item => sameAction(item, { id: action, label }));
          return (
            <button key={label.id} type="button" className="row" disabled={done} onClick={() => pick(label)}>
              <RowIcon>
                <Tag size={18} />
              </RowIcon>
              <span className="row-text">
                <span className="row-title">{label.name}</span>
                {done && <span className="row-value">Already in this swipe</span>}
              </span>
            </button>
          );
        })}
        {action === 'addLabel' && <NewLabelRow makeLabel={makeLabel} onAdd={pick} />}
        {!labels.length && action === 'removeLabel' && (
          <div className="row">
            <span className="row-value">You have no labels yet.</span>
          </div>
        )}
      </Group>
      <p className="group-note">Pick one. To add several labels, add another Add label.</p>
    </>
  );
}

function MoreFiltersPage({ pile, setFilters }: { pile: Pile; setFilters(filters: Partial<PileFilters>): void }) {
  const { filters } = pile;
  const age = filters.olderThan;
  return (
    <>
      <Group>
        <SelectRow
          title="Category"
          value={filters.category}
          options={[['', 'Any'], ...Object.entries(categoryNames)] as [PileFilters['category'], string][]}
          onChange={category => setFilters({ category })}
        />
        <FieldRow label="Older than">
          <span className="age-field">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              aria-label="Older than, amount"
              placeholder="Any age"
              value={age?.count ?? ''}
              onChange={event => {
                const count = Math.floor(Number(event.target.value));
                setFilters({ olderThan: count >= 1 ? { count, unit: age?.unit ?? 'd' } : null });
              }}
            />
            <select
              aria-label="Older than, unit"
              value={age?.unit ?? 'd'}
              disabled={!age}
              onChange={event => age && setFilters({ olderThan: { ...age, unit: event.target.value as 'd' | 'm' | 'y' } })}
            >
              <option value="d">days</option>
              <option value="m">months</option>
              <option value="y">years</option>
            </select>
          </span>
        </FieldRow>
        <FieldRow label="From">
          <input
            type="text"
            value={filters.from}
            onChange={event => setFilters({ from: event.target.value })}
            placeholder="Address, name or domain"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
        </FieldRow>
        <SwitchRow
          title="Has an attachment"
          checked={filters.hasAttachment}
          onChange={hasAttachment => setFilters({ hasAttachment })}
        />
        <SwitchRow title="Has none of my labels" checked={filters.noLabels} onChange={noLabels => setFilters({ noLabels })} />
      </Group>
      <p className="group-note">
        These make the count Gmail's estimate. Gmail checks labels per message, so a conversation where only one message has a
        label may still count as having none.
      </p>
    </>
  );
}

export const displaySwipe = (swipe: Swipe) => ({ ...actionUi[mainAction(swipe)], label: actionVerb(swipe) });
export function mailEditor(known: GmailLabel[], makeLabel: LabelMaker): Editor<Pile> {
  return {
    newPile,
    summary: pile => pileSummary(pile.filters),
    display: displaySwipe,
    describe: swipeText,
    detail: action => action.label?.name,
    choices: gestureActionIds.map(id => ({
      action: { id },
      ...actionUi[id],
      label: actionLabels[id].verb,
      standalone: standaloneActionIds.includes(id),
      replaces: id === 'markRead' ? ['markUnread'] : id === 'markUnread' ? ['markRead'] : [],
      configure:
        id === 'addLabel' || id === 'removeLabel'
          ? (pile, direction, add) => (
              <LabelPickPage pile={pile} direction={direction} action={id} known={known} makeLabel={makeLabel} add={add} />
            )
          : undefined,
    })),
    normalize: next => ({ ...next, allFromSender: next.allFromSender && coversSender(next) }),
    actionNote: 'All of them happen with one swipe, and one undo reverses them. Read and Skip work only on their own.',
    deleteMessage: 'The pile and its swipes go away. Your mail and labels stay as they are.',
    options: (current, onChange) =>
      current.actions.length > 0 &&
      coversSender(current) && (
        <Group>
          <SwitchRow
            title="All from this sender"
            value="Also sorts the sender's other conversations in this pile, up to 100, with one undo."
            checked={current.allFromSender}
            onChange={allFromSender => onChange({ ...current, allFromSender })}
          />
        </Group>
      ),
    rules(pile, onChange, open, key) {
      const setFilters = (filters: Partial<PileFilters>) => onChange({ ...pile, filters: { ...pile.filters, ...filters } });
      if (key === 'more') return <MoreFiltersPage pile={pile} setFilters={setFilters} />;
      if (key === 'hasLabels' || key === 'lacksLabels') {
        return (
          <>
            <Group>
              <LabelChecklist
                known={known}
                chosen={pile.filters[key]}
                makeLabel={key === 'hasLabels' ? makeLabel : undefined}
                onChange={labels => setFilters({ [key]: labels })}
              />
            </Group>
            <p className="group-note">
              {key === 'hasLabels'
                ? 'The pile holds conversations with every label checked.'
                : 'The pile leaves out conversations with any label checked.'}
            </p>
          </>
        );
      }
      const { filters } = pile;
      const more = moreFiltersSummary(filters) || 'Category, age, sender, attachment';
      return (
        <>
          <Group title="Conversations">
            <SelectRow
              title="Read or unread"
              value={filters.read}
              options={[
                ['unread', 'Unread'],
                ['read', 'Read'],
                ['any', 'Either'],
              ]}
              onChange={read => setFilters({ read })}
            />
            <SelectRow
              title="Where"
              value={filters.where}
              options={[
                ['inbox', 'Inbox'],
                ['archived', 'Archived'],
                ['anywhere', 'Anywhere'],
              ]}
              onChange={where => setFilters({ where })}
            />
            <NavRow title="Has labels" value={names(filters.hasLabels)} onClick={() => open('hasLabels', 'Has labels')} />
            <NavRow
              title="Doesn't have labels"
              value={names(filters.lacksLabels)}
              onClick={() => open('lacksLabels', "Doesn't have labels")}
            />
            <NavRow title="More filters" value={more} onClick={() => open('more', 'More filters')} />
            <FieldRow label="Gmail search">
              <input
                type="text"
                value={filters.search}
                onChange={event => setFilters({ search: event.target.value })}
                placeholder="Optional, such as subject:invoice"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
            </FieldRow>
          </Group>
          <p className="group-note">{pileSummary(filters)}</p>
        </>
      );
    },
  };
}
