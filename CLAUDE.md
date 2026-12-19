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
  Only English exists so far (`src/i18n/en.json`).
- iPhone: released as a free web app that people add to their home screen (decided 2026-12-19,
  to avoid Apple's $99/year developer fee). No App Store for now.
- Android: Play Store under the user's own name (one-time $25), unless the user decides otherwise.
- Hosting for the web app is not chosen yet (GitHub Pages, Netlify or Cloudflare Pages are free options).
- Later: a Mafia game on the same engine. Not part of v1.

## Stack
Expo SDK 57 (React Native 0.86, React 19.2), TypeScript 7 strict, Jest 29 (jest-expo), Expo Router.
Check package.json for the actual versions.
- `npm test` runs the tests, `npm run typecheck` the typecheck, `npm run web` the app in a browser.
- `npm run build:web` builds the installable web app into `dist/` (`scripts/build-web.mjs`: Expo export,
  then writes the offline service worker `dist/sw.js` with the list of files to keep).
- Web app files: `public/index.html` (page template: home-screen and full-screen settings),
  `public/manifest.webmanifest`, `public/icons/` (made by `node scripts/make-icons.mjs`).
- Starting the Expo dev server may rewrite `tsconfig.json` (drops the `.expo/types` and `expo-env.d.ts` lines).
  Don't commit that change unless the user agrees.

## Working setup
- The user has a Windows PC and an iPhone. No Mac, no Android phone.
- The user is new to Claude Code: explain steps plainly.
- Work on branches. Ask before merging into `main`, pushing, or deleting branches.
- Run the tests and typecheck before calling work finished.

## Branches (checked 2026-12-19)
All work is one straight line; nothing has been merged into `main` yet:
`main` → `m2-engine-setup` → `wip-app-screens` → `m3-prototype` → `m3-design-fixes` → `add-claude-md`
- `main`: the user's original start (one commit).
- `m2-engine-setup`: rules engine.
- `wip-app-screens`: one commit of app screens; it is fully contained in `m3-prototype`, so it holds nothing extra. Can be deleted (ask first).
- `m3-prototype`: playable English prototype.
- `m3-design-fixes`: design pass 1, branched from `m3-prototype`. The newest work.
- `add-claude-md`: this file, branched from `m3-design-fixes`.

## Rules
Source of truth: the Rulebook, Narrator Guide and Role Compendium (64 roles) in Claude Docs.
There is no `docs/` folder in the repo: ask the user for an export when a rule is needed. Never invent a rule.

Open rule questions, with the provisional defaults in the code:
- Doppelganger (copies on even nights: 2, 4, …) picks the Robber, Faceless Villager, Lady or Fool: nothing happens (`MIRROR_NEVER` in `nightPlan.ts`; the Priest can never be copied either, which is confirmed by the Narrator Guide).
- Ghost killed at night: first letter comes at the next dawn, not the dawn his death is announced.
- Puppeteer forces the Witch's poison onto the Witch herself: allowed.
- Doppelganger's failed copy: crossed arms only, the target's card is not shown.

## Design
Tokens live in `src/ui/theme.ts` (mirrors the Figma file "Werewolf game"; change both together).
- Dark night background #12121A, red buttons #CB3530, disabled primary buttons #4A111A.
- Palette in the code: #4A111A #711A1F #931515 #CB3530 #222233 #474B6B #6E7299 #B89B6D #E6D3A3, greys #161616 #2A2A2A #303030 #555555 #9A9AA8, text #FFFFFF.
  The roadmap also lists #F8F3E6; it is not used in the code (main text is white). Ask before adding it.
- Faint text #9A9AA8. Secondary button outline #6E7299.
- Cinzel only for titles, role names and the card mark. Inter for everything read aloud or tapped.
- Sentence-case labels, full-width bottom buttons.
- The moon is drawn in code (`Moon` in `src/ui/kit.tsx`), a placeholder for final artwork. `Screen` shows a corner moon by default; the start, deal and game-over screens turn it off.

## Next steps
1. The 20+ scripted test games (every role at least once).
2. Try the web app on a real iPhone (needs hosting, or the PC and phone on the same Wi-Fi).
3. Test Custom mode and special roles.
4. Arabic: right-to-left layout, a font with Arabic letters, zero letter spacing.
5. Get the user to confirm the draft narrator lines for Triple Face and Shadow Wolf.
6. Log issue: the mayor election appears under "Night 1".
7. Role card redesign; decide whether the start, deal and game-over screens also get the corner moon.
8. Translations, hosting for the web app, Play Store account and material, Google closed test, release.

## Before release
- Trademark check for "Blood Moon" (the user does this).
- Choose the permanent app identifier before the first Android build (none is set in app.json yet).
- Choose the web address: once people add the web app to their home screen, moving it means they lose saved games.
- Replace the placeholder icons (Expo's grid in `assets/`, the drawn moon in `public/icons/`).
- Confirm source and licence of all pictures. The repo has only the app icon, splash and favicon; the moon is drawn in code, and no villager, Seer or Cupid pictures are in the repo yet.
