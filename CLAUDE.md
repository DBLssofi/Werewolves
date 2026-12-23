@AGENTS.md

# Blood Moon: Werewolf Game Master

Narrator assistant app for the Blood Moon werewolf tabletop game.
Taken from the project roadmap on 2026-12-19 and checked against the code (branch `m3-design-fixes`) the same day.
The roadmap may lag behind the code: if they disagree, check the repo and ask the user.

## Product decisions (do not change without asking)
- Used by the narrator only, on one device. Phones only for v1 (`supportsTablet: false` in app.json).
- Fully offline: no server, analytics, crash reporting or ads. The iPhone web app is plain static files
  on free hosting; after the first visit it runs with no internet.
- Free, no in-app purchases.
- Languages: English, Arabic (right-to-left), French, German. The user reviews Arabic and French.
  English, French and Arabic exist so far (`src/i18n/en.json`, `fr.json`, `ar.json`), plus Algerian (`dz.json`, code `ar-DZ`).
- iPhone: released as a free web app that people add to their home screen (decided 2026-12-19,
  to avoid Apple's $99/year developer fee). No App Store for now.
- Android: Play Store under the user's own name (one-time $25), unless the user decides otherwise.
- Web app hosting: Cloudflare (free), at https://blood-moon.bloodmoon-game.workers.dev (Cloudflare project
  `blood-moon`, account subdomain `bloodmoon-game`). Don't change the address: installed copies would lose saved games.
- Later: a Mafia game on the same engine. Not part of v1.

## Stack
Expo SDK 57 (React Native 0.86, React 19.2), TypeScript 7 strict, Jest 29 (jest-expo), Expo Router.
Check package.json for the actual versions.
- `npm test` runs the tests, `npm run typecheck` the typecheck, `npm run web` the app in a browser.
- `npm run build:web` builds the installable web app into `dist/` (`scripts/build-web.mjs`: Expo export,
  then writes the offline service worker `dist/sw.js` with the list of files to keep).
- Web app files: `public/index.html` (page template: home-screen and full-screen settings),
  `public/manifest.json`, `public/icons/` (made by `node scripts/make-icons.mjs`).
- Publishing: Cloudflare is linked to GitHub. Every push to `main` builds (`npm run build:web`) and publishes
  (`npx wrangler deploy`, settings in `wrangler.jsonc`) within minutes. So pushing to `main` = publishing to
  players: check work on a branch first, and ask the user before every merge into `main`.
  Installed iPhone copies pick up an update on the second opening after it goes live.
- Starting the Expo dev server may rewrite `tsconfig.json` (drops the `.expo/types` and `expo-env.d.ts` lines).
  Don't commit that change unless the user agrees.

## Working setup
- The user has a Windows PC and an iPhone. No Mac, no Android phone.
- The user is new to Claude Code: explain steps plainly.
- Work on branches. Ask before merging into `main`, pushing, or deleting branches.
- Run the tests and typecheck before calling work finished.

## Branches (checked 2026-12-19)
`main` holds all work (rules engine, prototype, design pass 1, web app, night-choice fixes) and is what players get.
The old branches `m2-engine-setup`, `m3-prototype` and `m3-design-fixes` (on GitHub) and the local branches
`add-claude-md`, `web-app` and `fix-night-choices` are fully contained in `main`: they can be deleted (ask first).
`wip-app-screens` was deleted on 2026-12-19 (it held nothing extra).

## Rules
- Decided by the user 2026-12-20 (the documents don't settle it): the roles in play are announced to everyone before the first night ("Roles in this game" on the Before night falls screen), so the narrator may explain any role freely.
- Renamed by the user 2026-12-20: the Parrot Wolf is called the **Echo Wolf** in the app (the rule documents may still say
  Parrot Wolf). Its role id stays `parrot_wolf` so saved games keep working.
Source of truth: `docs/rulebook.md`, `docs/narrator-guide.md` and `docs/role-compendium.md` (64 roles), exported from
Claude Docs on 2026-12-19, plus `docs/app-spec.md`. They are on the user's PC only: `docs/` is in .gitignore because the
GitHub project is public; never commit or push them. If the folder is missing, ask the user for the files.
Read the role's sheet before changing a rule. If the documents don't settle it, ask the user. Never invent a rule.

Open rule questions, with the provisional defaults in the code:
- Doppelganger (copies on even nights: 2, 4, …) picks the Robber, Faceless Villager, Lady or Fool: nothing happens (`MIRROR_NEVER` in `nightPlan.ts`; the Priest can never be copied either, which is confirmed by the Narrator Guide).
- Ghost killed at night: first letter comes at the next dawn, not the dawn his death is announced.
- Confirmed by the user 2026-12-19: the Doppelganger's failed copy shows crossed arms only, not the target's card.
- Confirmed by the user 2026-12-19: jail and Devil Wolf blocks can't stop the Cat's scratch ("a special case").
  Read as: she still scratches; the jail still protects her. Ask before also stopping the Warden or Devil Wolf from
  choosing her, or exempting her from a permanent block.
- A Bear whose abilities were removed for good (permanent Devil Wolf block) is announced as silent.
- Confirmed by the user 2026-12-19: the Witcher may trap himself, the Doctor examine himself, the P.I. check himself,
  and the Lonely Wolf may kill other wolves.
- The Dark Wolf may paralyse himself or a wolf (Compendium). The Lonely Wolf's hunt, a sword strike and the Avenger's
  guess can't target the actor (not in the documents; self-targeting would be pointless).
- Confirmed by the user 2026-12-19: the Devil Wolf cannot block himself; the Puppeteer may make the Seer check
  herself and the Witch poison herself.
- Confirmed by the user 2026-12-20: the robbed player loses the power at once (not called that night); the Robber uses it from the next night.
- Decided by the user 2026-12-21 (not in the documents): the Witch can't poison the player she is shown (`shownToWitch`). Shown nobody,
  she may poison anyone, so a refusal never gives a secret away. The Puppeteer's forced poison is unchanged.
- Decided by the user 2026-12-21 (not in the documents): the plague spreads by contact (`touched` in `nightActions.ts`). A sick Witch infects
  the player she heals, a sick Salvator the player he protects, and the Guest and the host infect each other; it counts from that night and the Doctor can cure it the same night. Provisional
  defaults: the Rat never catches it, and someone already sick keeps their date. The narrator gets a private note. The Cat's scratch
  can't carry it (she and the wolf die at that dawn anyway). More carriers: ask first.
- Decided by the user 2026-12-23 (replaces the documents): the Troublemaker wakes **first** (step 1). His swap moves every night attack and also the
  Salvator's protection, the Knight's guard, the Warden's jail and the Devil Wolf's block (`swapped` in `nightActions.ts`), so the Witch is shown the
  real victim. Provisional defaults: checks, the Witch's heal, the plague, the Dark Wolf's paralysis, the Witcher's trap and Forger's items don't move;
  a moved block can land on a wolf.
- Decided by the user 2026-12-23 (replaces step 39 for infections): the infected player is tapped during the wolves' call and sees them at once
  (`infectedTonight`, result `told`). He still joins the pack's call from the next night. A turned Cursed is still told at dawn. Provisional: the tap
  doesn't count as "woken" for the Owl. From then on his own night calls carry the infection sign (`InfectionMark`, narrator only).

`randomGames.test.ts` plays random whole games through `dispatch` the way the screens do and fails on contradictions
(crashes, frozen games, dead players acting or coming back, offered choices refused, wrong winners, save/load drift).
`SIM_GAMES=5000 SIM_REPORT=1 npx jest randomGames` plays more and prints what each role was allowed to do.

The night screen offers only the players the rules accept (`targetChoices` in `callForms.ts` asks
`applyNightAction`), so a choice rule lives in one place: the engine. Fix rules there, with a test.

## Design
Tokens live in `src/ui/theme.ts` (mirrors the Figma file "Werewolf game"; change both together).
- Dark night background #12121A, red buttons #CB3530, disabled primary buttons #4A111A.
- Palette in the code: #4A111A #711A1F #931515 #CB3530 #222233 #474B6B #6E7299 #B89B6D #E6D3A3, greys #161616 #2A2A2A #303030 #555555 #9A9AA8, text #FFFFFF.
  The roadmap also lists #F8F3E6; it is not used in the code (main text is white). Ask before adding it.
- Faint text #9A9AA8. Secondary button outline #B89B6D (was #6E7299 before 2026-12-20). Ink #12030A (button borders).
- Cinzel for titles, role names, the card mark and button labels (decided 2026-12-20: labels are short, so
  Cinzel stays readable). Inter for everything read aloud and for options, names and announcements.
- Arabic fonts (2026-12-21): El Messiri beside Cinzel, IBM Plex Sans Arabic beside Inter (`ARABIC_FONT` in theme.ts).
- Buttons in the "ink print" style (2026-12-20): blood-red #931515 or near-black face, ink border #12030A with
  a thicker ledge underneath, thin gold inner line, halftone dots on primary, gold #B89B6D outline on secondary,
  radius 4, labels in sand #E6D3A3. Not yet copied to the Figma file.
- Art style (2026-12-20): all artwork looks like a printed comic engraving: ink outlines, flat shades,
  halftone dots, wine-red / tan / cream palette, like the user's medieval presentation template.
- Role cards (2026-12-20, `src/ui/RoleCard.tsx`, mockup "A: parchment"): wine back with printed dots, double gold frame,
  the inked moon and the card mark; parchment face with brown ink frames, the role's picture (or, until it has one, its
  first letter in a round seal), the name on a band in the team's colour (werewolf blood red, village
  brown, neutral slate) and the team underneath (`card.team.*`). The name is measured and shrunk to fit its band.
- Role pictures (2026-12-20, `assets/images/roles/<roleId>.webp`, listed in `src/ui/rolePictures.ts`): an inked portrait in a
  thin round frame themed for the role, with one part breaking out of the frame (Witch's hat, Salvator's blessing hand, wolves'
  ears, Hunter's crossbow...). 512 px WebP with transparency, about 40 KB; the frame fills the middle 1/1.3 of the square.
  Made in the user's Gemini app (portraits and frames separately, then the frame break as an edit), framed and cut out with
  scripts. Done: the 8 classic roles (Villager, Werewolf, Alpha Wolf, Dark Wolf, Seer, Witch, Salvator, Hunter) and 7 wolves
  (Avenger, Devil, Dream, Mystic, Echo, Shadow, Sneaky); then (2026-12-20) the Lonely Wolf, Minion, Apprentice Seer, Beholder, Aura Seer and P.I.; then (2026-12-21) a new Lonely Wolf (buff, white, scarier), Lycan, Mason, Little Girl, Bear, Owl, Prince, Musketeer, Bodyguard, Knight, Forger, Priest, Warden, Wise, Diseased, Hero, Thug, Witcher, Dictator, Guest and Lawyer; then (2026-12-22) new pictures for the Owl, Diseased and Dictator, and the Raven, Cat, Sheep, Rat, Judge, Doppelganger (a shapeshifter caught mid-change, half ash-grey creature and half villager, not a man with a mask: user, 2026-12-22), Faceless Villager, Robber, Lady, Fool, Drunk and Triple Face, a new Witcher, and the last 11 (Ghost, Cupid, Cursed, Wild Child, Troublemaker, Puppeteer, Hoodlum, Angel, Sect Leader, Dark Cupid, Doctor). All 64 roles have a picture. Since 2026-12-20 each picture is one Gemini request with a finished card
  (the Witch) attached as style reference; Gemini's app allows only a few pictures before a cooldown; start a new chat for every picture (user's tip, 2026-12-21): when it answers "out of tool calls", a new chat usually works; the message is usually a glitch, not the real limit: check gemini.google.com/usage (user's tip, 2026-12-22) and keep trying in new chats while there is usage left. Wait about 3 minutes and check that Gemini has really finished: it can say "out of tool calls" and still deliver the picture a little later. When Gemini refuses, use the user's ChatGPT app (user, 2026-12-22): same Witch reference and prompt starting with "Create an image."; it matches the style, and the free plan gives 3 pictures a day. A tail or limb that breaks the frame must visibly grow from the body (user, 2026-12-22: the Rat), and hands stay whole, in front of the chest and inside the frame: let a thing break out instead (user, 2026-12-22: the Doctor's beak, the Hoodlum's club, the Troublemaker's fleeing hen). The Troublemaker is a bare-headed teenager with an evil laugh, the village in chaos behind him (user, 2026-12-22). Its save dialog can't write to the scratchpad: save to Downloads, then move.
  The Salvator is a young, silver-haired, blessed man with a halo, not a warrior (user, 2026-12-20).
- Player count screen (2026-12-20, `app/setup/players.tsx`, `src/ui/PlayerTable.tsx`): one small card back dealt around the
  inked moon per player, turned to face the middle, the suggested wolves glowing red; the number sits on the moon. Holding
  + or − (any `StepButton`) keeps counting fast.
- Other setup screens (2026-12-20): Mode is two inked tiles with a fan of cards (`CardFan`: Classic shows real cards, Custom card
  backs); Choose the roles shows the deck as role cards (× n badges; in Custom each card has its own − and +, unused ones dimmed)
  under a panel with the card count and a wolves/village scale (`BalanceScale`); Settings puts each question in a panel; the deal's
  pass-the-phone screens show the table (`PlayerTable` with `turn`: whose turn glows gold, players already dealt are dimmed).
- Narrator review after the deal (2026-12-20, `app/review.tsx`, `src/ui/RoleTile.tsx`): team counts in team-coloured pills, each
  player as a tile with the role portrait and the role in its team colour, wolves on blood-red tiles. "Show one player" hides
  every role (card backs with seat numbers, no red tiles) because a player is looking.
- Player tiles in the game (`Seat` in kit.tsx, 2026-12-20): ink-print tiles, the seat number on a small card back, picked =
  gold frame on a blood-red face. The mayor's tile carries a gold crown (`MayorBadge`) on every game screen; the mayor election
  screen shows the big crown above its title.
- Game screens (2026-12-20, `src/ui/Scroll.tsx`): everything the narrator reads to the table sits on a parchment scroll
  (`ReadAloud`: night scripts, dawn announcements, the day's speaking order and results, the rules before night falls); the
  narrator's own information is a gold-framed `Note`; each night call opens with the role's portrait and name (`CallHeader`,
  the pack uses the Werewolf). Game screens have no corner moon. Game over shows every role as a `RoleTile` (eliminated = faded).
- Before night falls (user, 2026-12-21: no blocks of text): the settings are four tiles (`RuleTiles`), the roles in play are cards by team
  (`RolesInPlay`); tapping one opens `RoleSheet` with the words to read aloud.
- Voting (user, 2026-12-21): one voter at a time on its own screen (`VoteTurn` in `VotePanel.tsx`), then a summary where a tap changes a vote.
- Speaking order (user, 2026-12-23, `SpeakingPanel.tsx`, `speakingOrder` in `day.ts`): on the day screen the narrator enters who speaks first and who is
  next; the vote follows that order, the mayor last. Optional: without it the vote goes by seat number.
- Mayor election (user, 2026-12-23, `app/game/mayor.tsx`, rules in `election.ts`): tap 2 or 3 candidates (more: the app draws 3; one: mayor without a vote; nobody: random),
  then every player votes, one at a time in a random order, on posters (`Poster.tsx`). A tie is voted again between the tied, then drawn. The crown flies to the winner's seat
  (`PlayerTable` with `crowned`) and DBLS holds it up. The same screen elects a new mayor when one falls ("Hold the election").
- Hand signs (user, 2026-12-23, `SignPicture.tsx`, `signPictures`): DBLS shows them. The Seer's "a wolf" is a hand bent like a claw (was thumb down; the engine's answer is
  still `thumbDown`), also shown to a new wolf; the Alpha infects by biting his own hand (was a fist). Choices told apart by a sign are pictures to tap (`FORM_SIGN` in `night.tsx`).
- "Your move" (user, 2026-12-23, `YourMove.tsx`, `handPictures.ts`, `assets/images/hands/`, texts `moves.*`): the parchment holds only words to say (no brackets in scripts, tested);
  a strip under it shows the narrator's hand signs as close-ups with DBLS's sleeve. The card in the hand is the game's own card back: redo it if the back changes. Triple Face has a script per night (`scriptNight1`, `scriptNight2`).
- A power used up tonight still counts as acting until its holder sleeps (`actsTonight` in `session.ts`), so the result is shown instead of crossed arms.
- Dawn news (user, 2026-12-23, `app/game/dawn.tsx`, `DawnNews.tsx`): one piece per tap: all the deaths on gravestones (role carved only when cards are shown), then the Cat, the paralysed
  player, the Bear, the Ghost's letter; DBLS laughs when nobody died. What the narrator does before waking the village comes first, on its own page. Pictures in `assets/images/dawn/`.
- The end of a game (user, 2026-12-23, after the 16-bot test game): the dawn or day screen stays open with its last news (`momentOf` in `session.ts` gives the night or day it ended on) and its button
  "See who won" leads to Game over, where DBLS tells the night's hidden turns, one per tap (`DblsStory`, `storyOf` in `story.ts`, at most 6, texts `story.*` in the dbls files). The back arrow follows the game to the right screen (`GameTopBar`).
- Day 1: DBLS also says hints are fine (`says.hint`). A ready-made deck marked `expert` in `presets.ts` says so on its tile (Full Moon Madness).
- DBLS's "الدوار دخل في حيط" (user, 2026-12-23): when the village executes its own player with a power, every time (`dayComment`), only when cards are shown.
- Eliminated today (user, 2026-12-21, `Eliminated.tsx`): the card turns over to show the role (stays face down when cards are hidden).
  If the Bodyguard dies for the Prince, the announcement names who really died.
- Night scripts are split (user, 2026-12-20): `roles.<id>.script` / `calls.packScript` hold only the wake-up part; the
  "go back to sleep" part is `roles.<id>.sleep` / `calls.packSleep` / `calls.swordHolderSleep`, shown in `SleepSheet` (slides up
  after the choice or a skip, with the result first, "Chosen: …" when there is nothing else to show). Each call opens with
  `CallHero` (portrait before a faint moon, woken players as chips). Dawn and day open with `PhaseHero` (the inked sun picture `assets/images/sun.png`, made in code like the moon with
  `Sun`'s warm glow). Their background is a sky (`Screen sky="dawn" | "day"`, colours in `sky` in theme.ts, chosen 2026-12-20):
  dawn a red-to-amber sunrise fading to dark, day warm brown. Night stays ink #12121A.
  Both animate when they open (`useEntrance` in kit.tsx, skipped when the phone asks for reduced motion): at dawn the sky
  warms from the night's ink over 2.6 s while the sun rises from behind a horizon; the day fades from the dawn sky and the sun climbs a little.
  Nightfall mirrors it (`Nightfall` over the night screen, once per night): the day sky (or the ink before Night 1) darkens while
  the blood moon rises with the night's name, then it fades away; it never blocks a tap. Under the dawn and day skies, `Panel`
  and `Seat` turn warm brown (`warmSurface`, `warmBorder`, `warmDeep`) instead of the night's grey.
- Role briefings (2026-12-20, `src/ui/RoleBriefing.tsx`, texts `roles.<id>.brief.{tell, do[], know[]}`, written from the Compendium): "Tell the players" on parchment, "What you do", "Good to know". Shown on night calls (open by itself until the role has acted in an earlier night, then one tap away; the pack's also covers the Alpha and, on Night 1, the Dream Wolf), on the Hunter's shot, on the review screen (tap a tile), in All the roles, and the "tell" part in Roles in this game. Done for all 64 roles (2026-12-20); the user has not reviewed the texts of the last 49 yet.
- Language screen (2026-12-21, `app/language.tsx`): the languages are cards dealt on the table: finished ones face up with a portrait (`PORTRAIT`)
  and "Good night" in that language, the coming ones face down with the name on a band; the one in use has a gold frame and a tick.
- DBLS, the guide (user's idea, 2026-12-22; the user drawn as a slim medieval storyteller in a wine-red cloak): `src/ui/Dbls.tsx`, 17 pictures in
  `assets/images/dbls/` (`dblsPictures.ts`), all texts in `src/i18n/dbls/<language>.json` (English, and since 2026-12-22 French and Arabic, not reviewed by the user yet: `docs/dbls-french-review.md`,
  `docs/dbls-arabic-review.md`, on the PC only; in a language without that file he doesn't appear; keep bubbles and faces the same in every language). `DblsTalk` explains a role to its player, one speech bubble per tap with a new face, never a block of text: at the deal and in "show one
  player" (only after the card was seen) and in All the roles. `DblsAside` whispers a remark to the narrator (`comments.ts` decides which; once per game each) on
  the night's sleep sheet and at dawn: dark with a gold line, never parchment, and never shown to players. Remarks describe choices, not outcomes.
  `DblsSays` (user, 2026-12-23, after a test game with 12 bots; texts `says.*`): he tells the whole table a rule when it is needed, on parchment: what a mayor is (first election),
  no role names or oaths (Day 1), what paralysed means (dawn, instead of the plain line). `DblsOathWarning` whispers to the narrator, before an oath is confirmed, that it cancels the vote.
  The user's photos are never committed (`docs/dbls/photos`, on the PC only).
- Sentence-case labels, full-width bottom buttons.
- The moon (`Moon` in `src/ui/kit.tsx`) is the inked moon picture `assets/images/moon.png` (512 px, rendered in Blender and
  inked like the home-screen art, 2026-12-20) with a halo drawn in code.
- Home screen (2026-12-20, `app/index.tsx`): `HomeScene` (sky, rising moon, `assets/images/village.webp`, fog, laid out
  on the art's 360 × 740 grid and scaled to cover) and `BloodTitle` (the title with blood drips). The web app (iPhones) uses
  `BloodTitle.web.tsx`, the approved preview's exact code (liquid filter, shine, falling drops, drips measured from the
  letters); native uses `BloodTitle.tsx`, a close copy without the filter (drips fixed for "BLOOD MOON"). The art and
  title start just below the status bar and are cut only at the bottom. A round menu button in the top corner (`CornerMenu`) opens
  How to play (`app/rules/`: the Rulebook in 6 chapters, texts in `rules.*`, written for players from `docs/rulebook.md`,
  plus "All the roles": every card by group, tap one for its quote and how it plays) and
  Language (`app/language.tsx`: English, French, Arabic and Algerian, with German shown as coming soon; the choice is saved). The moon rises and the drips grow once per app launch. `Screen` shows a corner moon by default; the start, deal and game-over screens turn it off.

## Next steps
1. Done 2026-12-20: 28 scripted test games (`scriptedGames.test.ts`, harness `__tests__/table.ts`), every role at least once; a test fails if a role is left out.
2. Done 2026-12-19: the web app works on the user's iPhone, offline too.
3. Done 2026-12-20: Custom mode tested (random games now also play lopsided Custom decks up to 50 players; the setup screen
   blocks bans correctly). Open: a deck with no wolves is allowed (Rulebook: "the narrator may pick any roles") and ends at
   the first dawn, so Choose the roles shows a "Good to know" note (never a block) for no wolves or only wolves
   (`deckCheck.ts`). Done 2026-12-21: 6 ready-made decks chosen by the user (`presets.ts`, texts `presets.decks.*`) and
   saved decks (`src/state/savedDecks.ts`, on the phone only), as tiles at the top of Choose the roles (`DeckPicker`).
   Picking a deck sets the player count to match.
4. Arabic fully translated 2026-12-21 (`src/i18n/ar.json`, every text), with the right-to-left layout
   (`dir` / `direction` set in `app/_layout.tsx`) and its fonts. The user approved the style of part 1 and still has to review the rest
   (`docs/arabic-review-1.md` and `-2.md`, on the PC only). Given to players on 2026-12-21, before that review, at the user's request.
   Names chosen by the user (2026-12-21): Alpha Wolf الذئب الأب, Cupid ملاك الحب, Dark Cupid شيطان الحب; Lycan المشبوه; the Wild Child's parent is قدوة (role model), never أب, because of الذئب الأب.
   Style: standard Arabic, the role's own gender in its lines, Western digits, no line assumes a player's gender. How it works: every text goes through
   `src/ui/AppText.tsx` (never React Native's `Text`), which drops letter spacing and sets the direction; join names with `joinNames`, take a seal's
   letter with `initial` (skips the article), write a score with `signed`, all in `src/i18n/direction.ts`; use start/end, never left/right, for anything that should mirror.
5. Done 2026-12-20: the user confirmed the narrator lines for Triple Face and Shadow Wolf.
6. Done 2026-12-20: the first mayor election is logged "Before the first night" (log time night 0), not under Night 1.
7. Done: role card redesign (2026-12-20) and pictures for all 64 roles (2026-12-22). Still to do: decide whether the start, deal and game-over screens also get the corner moon.
8. Inked pictures for the 6 How to play chapters (they borrow role portraits for now, `src/ui/rulePictures.ts`).
   French fully translated 2026-12-21 (`src/i18n/fr.json`, every text); the user approved the tone of part 1 and still has to review the rest
   (`docs/french-review-1.md` and `-2.md`, on the PC only). Given to players on 2026-12-21, before that review, at the user's request. Style: "tu" to
   one player, "vous" to several; no line assumes a player's gender ("Le village perd {{name}}", "Son rôle : ...") and no "de"
   before a name. Languages on offer: `LANGUAGES` in `src/i18n/index.ts`; checked by `translations.test.ts`.
   Algerian (الدزيرية, 2026-12-23): a gift to the friends the user played with at university in Algeria. Every text is written; the user corrects
   it bit by bit (`docs/algerian/review-part1.html` to `-part4.html`). The narrator speaks Algiers style (راح، حاب), DBLS western style (غادي، باغي).
   A game is اللعبة, never الطرح; Custom is كيما تبغي. Role names were chosen by the user (`docs/algerian/names.txt`). Never edit `dz.json` or
   `dbls/dz.json` by hand: change the sources in `docs/algerian/` (`node docs/algerian/make-dz.js`) and `docs/dbls/dz.txt`
   (`node docs/dbls/make-lang.js dz`), on the PC only. Only chosen by hand, never from the phone's language. El Messiri has no ڨ, so texts with it use IBM Plex
   Sans Arabic (`AppText.tsx`). Its language card shows DBLS making a heart (`assets/images/dbls/heart-card.webp`).
9. Translations, Play Store account and material, Google closed test, release.

## Before release
- Trademark check for "Blood Moon" (the user does this).
- Choose the permanent app identifier before the first Android build (none is set in app.json yet).
- Replace the placeholder icons (Expo's grid in `assets/`, the drawn moon in `public/icons/`).
- Confirm source and licence of all pictures. The repo has the app icon, splash, favicon, the moon picture and the home-screen
  village (`assets/images/`, rendered in Blender in this project; the werewolf shadow in the village was generated with
  Gemini through Figma AI, so check its terms before release). The role pictures (`assets/images/roles/`) were generated with
  Gemini (Figma AI and the user's Gemini app) and, for the Witcher, Faceless Villager and Robber, ChatGPT: check Google's and OpenAI's terms for them too.
