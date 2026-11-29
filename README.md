# nilmail

Sort your Gmail one swipe at a time. nilmail shows your conversations in piles, as a deck of cards, and every swipe does something in Gmail.

It runs in the browser on a computer and installs as an app on Android. It is a private app: only the Google accounts on its allow-list can sign in.

## What it does

- **Piles.** A pile is a set of filters with its own swipes; tabs under the header switch between them, and the app opens on the first.
  - Filters: unread, read or either; in the inbox, archived or anywhere; labels it has; labels it doesn't have; and, under More filters, category, older than, from, has an attachment and has none of your labels. Any Gmail search covers the rest.
  - Unread (unread inbox mail) and Read (read inbox mail) are the piles at the start. They can be edited, reordered or deleted like any other; add any other you need.
  - A pile loads a few conversations at a time, however much mail matches.
  - Each card shows the latest message: sender, subject, date and Gmail's preview text.
  - Each tab shows its pile's count: exact where Gmail keeps one (the inbox, or a pile on a single label), otherwise Gmail's estimate, shown as `~120`.
  - Refresh, in the header, starts again from the newest conversation and brings back skipped ones.
- **Four swipes per pile, each with one or more actions.** You set each direction's actions in settings, separately for each pile; one swipe does them all and one undo reverses them. Read and Skip work only on their own. A swipe can have a name, which its button shows. The defaults are:
  - right: Mark read + Archive
  - left: Delete (moves it to the Bin)
  - up: Read (opens the whole conversation)
  - down: Mark read

  Read's are the same, except that right only archives and down skips. Piles you add start with every swipe set to Skip, so they change nothing until you set them up.

  The same actions are on the buttons under the card and on the arrow keys.
- **Label actions** move mail between piles: Add label and Remove label, each with one label and as many as you like, and Remove all labels (only labels you made; Inbox, Starred and the like stay). For example: Remove label *todo* + Add label *done* + Archive.
- **Star and Important** add Gmail's star or important marker, alone or with other actions, such as Star + Archive.
- **Mark unread** sends a conversation back to unread, as a swipe action or from the read view's top bar. Mark read and Mark unread replace each other in a swipe.
- **All from the sender.** A swipe can be set, in its settings, to cover every conversation from the card's sender in the pile (up to 100), with one undo.
- **Unsubscribe** is in the read view's top bar when the sender offers it.
- **The read view** (swipe up) shows the whole conversation, with Archive, Delete, Mark unread, Skip and, when the sender offers it, Unsubscribe.
- **Material 3 design**, in light and dark, following the system setting.
- **A swipe guide** shows what each swipe does, laid out around a card, the first time a device opens nilmail; Settings → How to sort shows it again.
- **Undo** reverses any of the last 20 actions in Gmail. Use the bar that appears after each action, or Ctrl+Z.
- **Private by design.** Mail goes straight from Gmail to your device. The server part only renews the sign-in and stores nothing.

## Running it

```sh
npm install
npm run dev     # http://127.0.0.1:4173
```

Signing in needs a Google login client and three secrets; [docs/setup.md](docs/setup.md) walks through it, including the Cloudflare and GitHub setup for deploying.

## Checks

```sh
npm run lint && npm run typecheck && npm test
npm run test:e2e   # browser walkthrough against a fake Gmail; needs Chrome
```

More in [AGENTS.md](AGENTS.md) and [docs/architecture.md](docs/architecture.md).
