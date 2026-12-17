@AGENTS.md

# F4IYY blog

Personal site of Léopold (F4IYY), a ham radio operator in Nice. Astro, static output, published at https://f4iyy.github.io.

## Language

- Everything a visitor can read is in **English**: pages, menus, posts, table headers, dates, image captions, meta descriptions.
- The user writes in French. Reply in French, but when they give a text in French for the site, **translate it into English** before adding it. Keep their tone and meaning; do not embellish.
- Keep proper names as they are (summits such as "Fort de la Revère", places, callsigns).
- Ham vocabulary: "long fil" = long wire, "poste" = rig, "indicatif" = callsign.

## Commands

| Task | Command |
| --- | --- |
| Start the dev server (http://localhost:4321) | `npx astro dev --background` |
| Same, reachable from a phone on the Wi-Fi | `npx astro dev --background --host` |
| State / logs / stop | `npx astro dev status` / `logs --follow` / `stop` |
| Build, as the GitHub Action does | `npm run build` |
| Look at the built site | `npm run preview` |

`npm run build` is the only automated check (there are no tests): run it after every change to code or content.

### Debugging

- Run `astro dev status` first: the user may have started the server themselves. Do not stop a server you did not start.
- `astro dev logs` only works for a server started with `--background`.
- **Content missing or out of date in dev but fine in the build**: the server keeps the old content schema after a change to `CATEGORIES` or `src/content.config.ts`. Restart it, with `--force` if needed to clear the content cache.
- A build error names the file or activation at fault: an invalid frontmatter field, a missing log, or two logs for one activation.

## Content

Schemas are in `src/content.config.ts`; site name, links and blog categories are in `src/consts.ts`.

### Blog: `src/content/blog/<slug>.md`

- Required: `title`, `description`, `category`, `pubDate`. Optional: `updatedDate`, `heroImage`.
- `category` is a key of `CATEGORIES`: `antennas`, `aprs`, `3d-printing`. Adding a key there creates the menu entry and the category page.
- The current posts are lorem ipsum placeholders with made-up dates.

### Friends: `src/content/friends.json`

- One object per friend: `id`, `name`, `type`, `url`, `description`; optional `callsign`, `avatar`.
- `type` sets the icon: `operator` (one person) or `club` (a group).

### SOTA activations: `src/content/sota/<yyyy-mm-dd>-<ref>/index.md`

One folder per activation, for example `2026-12-13-f-am-643`, with its photos next to `index.md`. SOTA has its own menu, separate from the blog; the year pages and menu entries are generated from the dates.

```md
---
date: 2026-12-13
callsign: F4IYY/P
summit:
  ref: F/AM-643
  name: "Fort de la Revère"
  altitude: 696 # m
  points: 1
  locator: JN33qr
# Optional: summit.bonus, hike, station, weather, cover, photos
---

The story, in English.

## Log

| UTC   | Callsign  | Band  | Mode | S2S      |
| ----- | --------- | ----- | ---- | -------- |
| 09:17 | F8AST     | 2m    | FM   | I/LG-331 |
```

The log comes from **exactly one** of two sources; both or neither fails the build (`getLog` in `src/lib/sota.ts`):

1. **A Markdown table** in `index.md`, as above. The headers must be exactly `UTC`, `Callsign`, `Band`, `Mode`, and optionally `S2S` and `My callsign` (when several callsigns were used).
2. **An ADIF file** (`.adi` or `.adif`) in the folder, and no `## Log` section. It is read at build time by `src/lib/adif.ts`. If the log covers several summits, only contacts whose `MY_SOTA_REF` is this summit, or is empty, are kept.

Rules:

- Show bands (`20m`), never frequencies.
- Summit name, altitude, points and locator: reuse them from an earlier activation of the same summit, otherwise ask the user or have them look at the summit's SOTLAS page. Do not query the SOTA API from a script: its terms of service require prior approval for AI-generated software.
- Set `points: 0` when the activation has fewer than 4 QSOs, or when the summit was already counted in the same calendar year.
- Never invent contacts, gear, weather or story details: leave optional fields out.
- The 2021-2026 history was imported from SOTA CSV exports. The notes and first names in those exports were left out on purpose: do not publish them.

## Publishing

`.github/workflows/deploy.yml` builds the site and deploys it to GitHub Pages on every push to `main` or `master`, or by hand from the Actions tab.

- **Pushing publishes the site.** Commit or push only when the user asks.
- The remote is `F4IYY/f4iyy.github.io`, and its default branch is `main`. The repository setting Pages → Source must be "GitHub Actions".
- `site` in `astro.config.mjs` must match the published address.

### First publication: not done yet (as of 2026-12-17)

The local branch is `master` and shares no history with `origin/main`, which still holds an unmodified template. The workflow has never run on GitHub. When the user asks to publish:

1. Commit the local work, after a successful `npm run build`.
2. Keep the old template: push `origin/main` to a `chronicle-backup` branch.
3. Join the histories without a force push: `git merge -s ours --allow-unrelated-histories origin/main -m "Replace the old template"`.
4. Push to `main`. The user has to sign in to GitHub themselves.
5. Check the Pages source setting, the Action run, then the live site.

Once this is done, delete this subsection.

## References

Astro (AGENTS.md lists the guides to read before working on a given area):

- Documentation: https://docs.astro.build
- Command line: https://docs.astro.build/en/reference/cli-reference/
- Deploying to GitHub Pages: https://docs.astro.build/en/guides/deploy/github/

SOTA (Summits on the Air):

- Official site, with the rules: https://www.sota.org.uk
- SOTAdata, the log database and CSV exports: https://www.sotadata.org.uk
- SOTLAS, maps and summit pages: https://sotl.as (for example https://sotl.as/summits/F/AM-643)
- SOTAwatch, spots and alerts: https://sotawatch.sota.org.uk
- Reflector, the forum: https://reflector.sota.org.uk
- Summit API terms of service: https://api2.sota.org.uk/docs/index.html

ADIF (log file format):

- Official site, with the current specification: https://www.adif.org
