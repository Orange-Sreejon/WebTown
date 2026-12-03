# Privacy note (DRAFT, not published)

> Draft for the owner's approval. Not shipped: `docs/` is not part of the build. Fill in the placeholders in
> square brackets before it is published. Every statement was checked against the code on 2 December 2026; if the
> code changes (for example, analytics are added), this note must change with it.

---

# WebTown privacy note

_Last updated: [DATE]_

WebTown is a small browser game run by [OPERATOR NAME]. This note says what WebTown keeps about you, why, where, and
how to have it removed. Questions: [CONTACT EMAIL].

## The short version

- You can play as a **guest** without giving us anything. If you add an **email address**, we use it only to let you
  log in and to send you account emails (confirming your address, resetting your password).
- WebTown keeps what you make in the game: your house, your website, your drawings, and what you add to a Community
  Hall.
- There are **no ads, no analytics and no tracking** in WebTown. We don't sell your data or share it for marketing.

## What we keep, and why

| What | Why |
|---|---|
| A guest account (a random id), or your email address and a password you choose | To sign you in. Passwords are kept only as a hash by our login provider. |
| Your display name, your character's look and a few game settings | So other players in your town see who you are, and the game remembers your choices. |
| The towns you belong to, your house in each, and your furniture | To run the game. |
| Your website (pages, styles and images you upload) and your drawings | They are yours; the game shows them in your house. |
| In a town's Community Hall: what you draw on the shared canvas, your edits to the shared website, and moderators' actions with their notes | So everyone in that town sees them. They stay when you leave a town, shown as by "a former member". |
| Invitations you create | Stored only as a scrambled code (a hash), so the code itself can't be read back. |

Players in the **same town** see your name, look and position while you play, and can visit your house, your
website and your drawings. Players in other towns can't. Your movements and waves are sent live to the players in
your town and are not stored.

## In your browser

WebTown keeps a few things in your browser's own storage (not cookies): your login session, your sound settings and
the town you last chose. If you play "on this device only", your house, website and drawings stay in your browser
and are never sent to us.

## Who handles it for us

| Service | What it does for WebTown | What it sees |
|---|---|---|
| Supabase | Logins, the database and file storage, in [REGION] | Everything in the table above, and the network address you connect from |
| Cloudflare | Hosts the website (Cloudflare Pages) and checks that sign-ins come from a person, not a bot (Turnstile) | Your network address and basic browser information, for each visit |
| Resend | Sends account emails | Your email address and the email's content |

They process this only to provide their service to WebTown. Some of them may handle data outside your country.

## How long

Your account and what you made stay until you ask us to delete them. A guest account that is never used again may be
removed, with what it contains, after [PERIOD]. Our providers keep technical logs (such as network addresses) for a
short time, as set by their own policies.

## Your choices

- **See or correct:** your name and look can be changed in the game, in the account window.
- **Delete:** deleting your account from inside the game is not available yet. Write to [CONTACT EMAIL] from the
  email address on your account (or, for a guest, with your town's name) and we will delete your account and
  everything in it. Drawings and edits you made in another town's Community Hall can be removed too.
- **Guests:** a guest account lives in one browser. If you clear your browser's storage, that guest can't be
  recovered.

## Children

WebTown is not meant for children under [AGE] without a parent's or guardian's permission.

## Changes

If this note changes, the new version appears here with a new date.
