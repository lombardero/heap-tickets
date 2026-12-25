# The Drowsy Chaperone · Tickets

The ticket page for Happily Ever After Productions' *The Drowsy Chaperone*: every performance is a golden ticket you turn over to see the price; BOOK THIS DATE opens that night at Weeztix, where you choose how many and pay.

Live at **https://lombardero.github.io/heap-tickets/**

## Cast links

- Gable: **https://lombardero.github.io/heap-tickets/gable/**
- Stein: **https://lombardero.github.io/heap-tickets/stein/**

Each opens on that cast's nights (all nights are one tap away) and has its own WhatsApp preview. If a cast has no nights left, its link shows all nights.

## How it works

- **Nights, prices and sold-out come live from Weeztix.** The page reads the public feed of the HEAP shop (`shop.api.openticket.tech/<shop>/data`) every time it opens, so there is nothing to update here when a night sells out or a price changes.
- **Paying happens at Weeztix.** BOOK THIS DATE opens the Weeztix shop on the chosen night, with the discount code if one was entered; the buyer chooses the number of tickets and pays there (Weeztix can't take the number in the link).
- **If Weeztix can't be reached**, the page says so and links straight to the Weeztix shop. It never shows old prices.

## What's in here

| File | What it does |
|---|---|
| `index.html` | The whole page: layout, styles and behaviour |
| `weeztix.js` | Reads the Weeztix feed and builds the link to Weeztix |
| `gable/`, `stein/` | The cast links: the same page with that cast preselected (generated, not edited by hand) |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Changing things

- **Dates, times, prices, casts:** change them in Weeztix, not here. The page shows a night if its Weeztix event name starts with "The Drowsy Chaperone"; the cast comes from "CAST GABLE" / "CAST STEIN" in that name.
- **The page itself:** it is built and tested in a separate private project and copied here; GitHub publishes a change about a minute after it is pushed to the `gh-pages` branch.

## Good to know

- Times are shown as written in Weeztix (19:45 stays 19:45).
- Prices include the Weeztix fee, per ticket.
- The feed doesn't say how many seats are left, so the page never shows a count.
