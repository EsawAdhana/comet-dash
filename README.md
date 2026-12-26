# Game Night

All the games in one place: **https://esawadhana.github.io/comet-dash/games/**

Add that page to your Home Screen once (Share → Add to Home Screen) and open it once while online. Every game is then saved on the phone and works with no signal. Each game has an "All games" link back to the hub.

Names: a game that copies a branded game is called "<that game> Dupe" (Monopoly Dupe, Catan Dupe, Uno Dupe, Yahtzee Dupe, Connect 4 Dupe, Othello Dupe, Codenames Dupe, Heads Up Dupe); a classic with no owner keeps its plain name (Chess, Checkers, Sudoku, Minesweeper, 2048, Poker, Blackjack, Hearts, Spades, Battleship, Mancala, Farkle, Liar's Dice, Dots & Boxes, Imposter, Mafia). Use the same name on the hub, the game's title screen, its `<title>`, `apple-mobile-web-app-title` and `manifest.json`. Folder names and save keys keep the old names (`tycoon/`, `hexlands/`, `tycoon-save-v1`…) so links and saved games keep working.

Each game's title screen keeps a link to `../games/` (Comet dash: `games/`); in a Home Screen app there is no browser back button, so a rebuilt game page must keep it.

Developer note: run `node --check sw.js` before pushing a change to it (a syntax error there silently turns off offline saving for every game). Every page on esawadhana.github.io shares one Cache Storage. A service worker must only delete caches that start with its own prefix (`games-`, `hexlands-`, `imposter-`). The root `sw.js` caches the whole site; list new games in its `FILES`. Never delete other prefixes' caches or unregister other service workers (Hexlands' update button and service worker once wiped every game's offline copy this way); the hub also refills anything missing from `games-` whenever it is opened online.

## Chess

Full chess for one phone: a friend (the board can turn to face whoever is moving) or a bot at Easy, Normal or Hard. Every rule is in: castling, en passant, promotion with a piece picker, check, checkmate, stalemate, and automatic draws by threefold repetition, the 50-move rule or too little material to mate. Tap a piece to see its moves, undo, a hint, offer a draw or resign. The bot thinks in the background so the screen never freezes; the move generator is checked against the standard perft counts.

**Play:** https://esawadhana.github.io/comet-dash/chess/

## Checkers

American checkers on one phone: a friend or a bot (Easy, Normal, Hard). Jumps are compulsory, multi-jumps are tapped one landing at a time, men crowned on the far row become kings (crowning ends the move), and draws come from agreement, threefold repetition or 40 moves each with no jump and no man moved. Undo, hints, draw offers, resign, rematch swaps colours. The move generator matches the standard perft counts.

**Play:** https://esawadhana.github.io/comet-dash/checkers/

## Farkle

The push-your-luck dice game for 1–8 players on one phone (any can be bots). After each roll, set aside scoring dice, then roll the rest or bank. A roll with nothing scoring is a Farkle and loses the turn. Scoring: 1 = 100, 5 = 50, three of a kind = face × 100 (three 1s = 1,000), and each extra matching die doubles it; a 1–6 straight or three pairs = 1,500. Hot dice: score all six and roll all six again. Play to 5,000 or 10,000, with an optional 500 to get on the board; once someone reaches the target, everyone else gets one last turn.

**Play:** https://esawadhana.github.io/comet-dash/farkle/

## Mancala

Kalah rules on a board laid out for a phone (your pits down the left, your store at the bottom): sow counterclockwise, skip the other store, an extra turn when your last seed lands in your store, captures from an empty pit on your side, and the leftovers go to their owner when a side runs dry. 3 to 6 seeds per pit. Play a friend or a bot (Easy, Normal, Hard); sowing is animated seed by seed (fast or instant in settings), with undo.

**Play:** https://esawadhana.github.io/comet-dash/mancala/

## Othello Dupe

Othello rules on an 8×8 board: every move must flip at least one disc, a side with no move passes, and the game ends when neither side can move. Play a friend on one phone or a bot (Easy, Normal, or Hard, which searches deep and solves the last 12 empty squares exactly). Legal-move dots (can be turned off), undo, a best-move hint, and rematches swap colours.

**Play:** https://esawadhana.github.io/comet-dash/reversi/

## Battleship

Classic Battleship: five ships (5, 4, 3, 3, 2) on a 10×10 sea, one shot a turn, sunk ships revealed. Play a bot (Easy fires mostly at random, Normal hunts in a pattern, Hard works out where ships can still fit, about 44 shots per game) or a friend with private pass-and-play. Tap to place ships (tap again to turn one) or place them at random. Aim-then-fire by default so a mis-tap never wastes a shot; one-tap firing in settings.

**Play:** https://esawadhana.github.io/comet-dash/battle/

## Blackjack

Casino blackjack for 1–5 seats on one phone (any can be bots): 6-deck shoe, blackjack pays 3:2, dealer peeks for blackjack, double on any two cards and after a split, split to four hands (aces get one card each), insurance, late surrender, and a choice of dealer standing or hitting on soft 17. A hint switch shows the basic-strategy move and turns itself off after each hand, and every move is graded right, wrong or a close call; bots play it perfectly. Run out of chips and you can rebuy; the leaderboard counts rebuys.

**Play:** https://esawadhana.github.io/comet-dash/blackjack/

## Dots and Boxes

2–4 players on one phone (any can be a bot), boards from 3×3 to 6×6, two-tap line drawing so you never misdraw (one-tap available), undo.

**Play:** https://esawadhana.github.io/comet-dash/dots/

## Hearts

Classic Hearts for four: pass left/right/across/hold, 2♣ leads, no points on the first trick, hearts must be broken, queen of spades 13, shooting the moon. Any seats can be bots; private pass-and-play for humans. Play to 50 or 100.

**Play:** https://esawadhana.github.io/comet-dash/hearts/

## Spades

Partnership Spades for four on one phone (any seats can be bots): bid your tricks, Nil for ±100 (can be turned off), spades are trumps and can't be led until broken, 10 a trick for making the team bid plus 1 per bag, every 10 bags −100, missing the bid costs 10 a trick. Play to 250 or 500; a team at −200 loses. Private pass-and-play hands, a suggested bid, and a full breakdown after every hand. Bots make about 80% of their bids.

**Play:** https://esawadhana.github.io/comet-dash/spades/

## Codenames Dupe

Codenames-style team word game for 4+ players on one phone. The spymaster presses and holds to see the secret key (it hides the moment they let go), types the clue for the team, and the team guesses with a confirm step. Guess limits, assassin, running score, clue history, 560-word list.

**Play:** https://esawadhana.github.io/comet-dash/spymaster/

## Uno Dupe

Uno-style shedding card game for 2–6 players with the standard 108-card deck: Skip, Reverse, Draw Two, Wild, Wild Draw Four. Private pass-and-play hands, bots, scoring to 200/500 or a single round, optional stacking and "+4 any time" house rules.

**Play:** https://esawadhana.github.io/comet-dash/lastcard/

## Connect 4 Dupe

Drop discs, line up four. A friend on one phone, or a bot at easy, medium or hard (hard runs an alpha-beta search). Rematches keep a running score and swap who goes first; undo, a best-move hint, and an optional tap-to-aim, tap-to-drop mode.

**Play:** https://esawadhana.github.io/comet-dash/four/

## Liar's Dice

The bluffing dice game (Perudo rules) for 2–6 players. Pass-and-play hides everyone's dice; bots weigh binomial odds and what others have bid.

**Play:** https://esawadhana.github.io/comet-dash/liars/

Wild ones on or off (with the proper "half to switch to ones, double plus one to leave" rules), 3–5 dice each, a two-tap Liar call, and a full reveal after every challenge.

## Yahtzee Dupe

The classic five-dice game (Yahtzee rules) for 1–6 players: solo high score, pass-and-play, or bots that plan every hold with exact expected values.

**Play:** https://esawadhana.github.io/comet-dash/yacht/

Upper bonus (35 at 63+), +100 for each extra Yacht, forced joker rules, and two-step scoring so a stray tap can't burn a box.

## Poker (Texas Hold'em)

No-limit Texas Hold'em tournament for 2–8 players on one phone. With two or more humans a "pass to" screen keeps every hand private.

**Play:** https://esawadhana.github.io/comet-dash/holdem/

Correct no-limit rules: heads-up blind order, minimum raises, short all-ins that don't reopen the betting, side pots, split pots with odd chips to the left of the button, rising blinds, and places for players who bust in the same hand. Bots use Monte Carlo equity against each opponent's likely range.

## Catan Dupe

Settlement and trading game: 1v1, 3 or 4 players, on one phone (any mix of pass-and-play humans and bots, Casual or Strong) or with everyone on their own phone.

**Play:** https://esawadhana.github.io/comet-dash/hexlands/

The bank strip shows how many of each resource and development card are left; tap it to see what is in circulation. Ten maps (one is a new random island every game) plus a map editor. Points to win, hand limit, dice, robber, number layout and who goes first can all be changed, and each player picks a color. 1v1 starts with 15 points, a 9-card hand limit, balanced dice and a friendly robber. High point targets are capped on small maps, where the pieces and cards can run out before anyone gets there. Saves after every move.

Everyone's phone: one person hosts and gets a 4-letter code, friends join with it (or the invite link), and each phone shows only its own hand. The host's phone runs the real game and checks every move; the others get a copy with the other hands blanked out. Phones find each other through free public MQTT relays, then link directly over WebRTC when the network allows it (same Wi-Fi or hotspot), after which the game no longer needs the internet. Anyone can drop out and rejoin; the host can let a bot fill in. This lives in the root `link.js` (`GameLink`), written so other games can use it: the game supplies the state each phone may see and applies the moves that arrive. Keep `../link.js` and `../mqtt.min.js` in the game's service worker list.

Tests: `node hexlands/test.js` plays full bot games on every map and rule set and checks each fixed bug. For a release, bump the version in `hexlands/index.html`, `hexlands/version.json` and `hexlands/sw.js` together, and the root `sw.js`.

## Monopoly Dupe

Property trading board game for one phone: 2–6 players, any mix of pass-and-play humans and bots.

**Play:** https://esawadhana.github.io/comet-dash/tycoon/

Full classic rules: auctions, even building, the 32-house/12-hotel shortage, mortgages with 10% interest (including on traded lots), trades of lots, cash and Jail Passes with counter-offers, jail, both card decks, and bankruptcy to a player or the bank. House rules for starting cash, timed games, Free Parking jackpot, $400 on GO, rent in jail and even building. Saves after every move.

## Sudoku

Endless Sudoku that works offline: every puzzle is generated on the phone with exactly one solution and graded Easy, Medium, Hard or Expert by the techniques it needs. Pencil notes (cleared automatically when you place a number), undo, erase, hints, optional mistake highlighting, a pause that hides the board, and best times per level.

**Play:** https://esawadhana.github.io/comet-dash/sudoku/

## Minesweeper

Phone-shaped boards (Easy 9×9, Medium 12×16, Hard 16×26). The first dig is always safe and opens an area; tap to dig, hold to flag (or flip the Dig/Flag switch), tap a satisfied number to clear around it. Mines left, timer and best times.

**Play:** https://esawadhana.github.io/comet-dash/mines/

## 2048

Swipe to slide, equal tiles merge (each tile once per move, the classic rules). One-step undo, best score, keep going after 2048, and the game saves after every move.

**Play:** https://esawadhana.github.io/comet-dash/2048/

# Comet Dash

A neon arcade dodger: drag your comet, dodge rocks, chain stars.

**Play:** https://esawadhana.github.io/comet-dash/

**With friends:** tap *Play with friends*, create a room, share the invite link, start a race. Everyone flies the same course (same seed) and sees each other as ghost comets. Stars are shared, so grab them first; top score wins. If you crash early you can watch the rest. Multiplayer runs over a free public MQTT relay; no accounts or servers needed.

## Heads Up Dupe

The forehead guessing game. Hold the phone on your forehead, screen out; friends give clues; **tip down** for correct, **tip up** to pass (or play by tapping). 13 decks (Animals, Food, Act It Out, Around Asia, Movies & TV, Characters and more, about 900 words) plus decks you type yourself, 60/90/120-second rounds, optional players with turns and a running score, and no repeats until you've seen a whole deck. Works with rotation lock on (the card turns itself); on iPhone it asks once for motion access.

**Play:** https://esawadhana.github.io/comet-dash/headsup/

## Mafia

The secret-roles party game for 5 to 16 players with one phone and no narrator. Roles are handed out with press-and-hold privacy; every night the phone goes round and **everyone** picks someone (Mafia a victim, Doctor someone to protect, Detective someone to check, Villagers a harmless guess), each with the same number of screens so nobody can tell who has a power. Mornings announce who died, days have a discussion timer and a vote. Options: Mafia count (auto by group size), Doctor, Detective, and whether the dead reveal their role.

**Play:** https://esawadhana.github.io/comet-dash/mafia/

## Imposter

Pass-and-play word party game: everyone gets the same secret word except the imposter.

**Play:** https://esawadhana.github.io/comet-dash/imposter/

Set players and seat order, 1+ imposters (or a surprise count), whether the imposter knows or gets a similar word, who sees the category, 17 built-in categories plus your own, a discussion timer, and scoring. Works offline; add it to your Home Screen.
