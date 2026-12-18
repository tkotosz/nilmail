import { cardFromThread } from './message.ts';
import type { Gmail } from './gmail.ts';
import { senderSearch } from './pile.ts';
import type { GmailSearch, MailCard } from './types.ts';

/** How many conversations from one sender a decision can cover. */
const senderLimit = 100;

/**
 * The other conversations of the deck's search from the card's sender, newest first, at most `senderLimit` with the
 * card. `more` says the sender has more than that.
 */
export async function findFromSender(
  gmail: Gmail,
  search: GmailSearch,
  card: MailCard,
): Promise<{ others: MailCard[]; more: boolean }> {
  const { cards, more } = await loadCards(gmail, senderSearch(search, card.from.address), new Set([card.threadId]), {
    limit: senderLimit - 1,
    maxPages: 3,
  });
  return { others: cards, more };
}

/**
 * Loads up to `limit` cards for threads that match the search and are not in `exclude`. It always starts from the first
 * page, because the decisions since the last batch change which threads match, which would make an old page token skip
 * threads. Threads are fetched a few at a time, as Gmail refuses too many requests at once from one user.
 */
export async function loadCards(
  gmail: Gmail,
  search: GmailSearch,
  exclude: ReadonlySet<string>,
  { limit = 15, parallel = 5, maxPages = 10 } = {},
): Promise<{ cards: MailCard[]; more: boolean }> {
  const ids: string[] = [];
  let pageToken: string | undefined;
  let pages = 0;
  do {
    const page = await gmail.listThreads(search, pageToken);
    for (const id of page.ids) if (!exclude.has(id) && !ids.includes(id)) ids.push(id);
    pageToken = page.nextPageToken;
    pages++;
  } while (ids.length < limit && pageToken && pages < maxPages);

  const wanted = ids.slice(0, limit);
  const cards: MailCard[] = [];
  for (let start = 0; start < wanted.length; start += parallel) {
    const threads = await Promise.all(wanted.slice(start, start + parallel).map(id => gmail.getThread(id, 'metadata')));
    cards.push(...threads.map(cardFromThread));
  }
  // A round that finds nothing new ends the deck, even when more pages exist: they would hold only threads already seen.
  return { cards, more: cards.length > 0 && (ids.length > limit || Boolean(pageToken)) };
}
