# Game Night

All the games in one place: **https://esawadhana.github.io/comet-dash/games/**

Add that page to your Home Screen once (Share → Add to Home Screen) and open it once while online. Every game is then saved on the phone and works with no signal. Each game has an "All games" link back to the hub.

Developer note: every page on esawadhana.github.io shares one Cache Storage. A service worker must only delete caches that start with its own prefix (`games-`, `hexlands-`, `imposter-`). The root `sw.js` caches the whole site; list new games in its `FILES`.

## Hold'em

No-limit Texas Hold'em tournament for 2–8 players on one phone. With two or more humans a "pass to" screen keeps every hand private.

**Play:** https://esawadhana.github.io/comet-dash/holdem/

Correct no-limit rules: heads-up blind order, minimum raises, short all-ins that don't reopen the betting, side pots, split pots with odd chips to the left of the button, rising blinds, and places for players who bust in the same hand. Bots use Monte Carlo equity against each opponent's likely range.

## Tycoon

Property trading board game for one phone: 2–6 players, any mix of pass-and-play humans and bots.

**Play:** https://esawadhana.github.io/comet-dash/tycoon/

Full classic rules: auctions, even building, the 32-house/12-hotel shortage, mortgages with 10% interest (including on traded lots), trades of lots, cash and Jail Passes with counter-offers, jail, both card decks, and bankruptcy to a player or the bank. House rules for starting cash, timed games, Free Parking jackpot, $400 on GO, rent in jail and even building. Saves after every move.

# Comet dash

A neon arcade dodger: drag your comet, dodge rocks, chain stars.

**Play:** https://esawadhana.github.io/comet-dash/

**With friends:** tap *Play with friends*, create a room, share the invite link, start a race. Everyone flies the same course (same seed) and sees each other as ghost comets. Stars are shared, so grab them first; top score wins. If you crash early you can watch the rest. Multiplayer runs over a free public MQTT relay; no accounts or servers needed.

## Imposter

Pass-and-play word party game: everyone gets the same secret word except the imposter.

**Play:** https://esawadhana.github.io/comet-dash/imposter/

Set players and seat order, 1+ imposters (or a surprise count), whether the imposter knows or gets a similar word, who sees the category, 17 built-in categories plus your own, a discussion timer, and scoring. Works offline; add it to your Home Screen.
