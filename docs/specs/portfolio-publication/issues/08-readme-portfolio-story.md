# README with the portfolio story, live URL and screenshots

Status: ready-for-agent

## Parent

[Portfolio publication (Slices 38–41)](../spec.md)

## What to build

Someone landing on the repository understands the product and the reasoning behind
stopping within two minutes, without cloning anything.

The README is restructured, not replaced. The story takes the first screen: what
Mellon is, what it does, the stack, and one line on why it is not a commercial
product. The existing setup instructions move essentially intact to a "Running
locally" section at the end, so a developer cloning the repository still finds
everything they need. One entry point, no new file.

The "why it stopped" line links to the direction-change anchor at the top of the
internal roadmap, where the full argument is already written. **Do not duplicate
that argument into the README** — one line and a link.

Two consequences of that link are handled here. The internal roadmap becomes the
project's public reasoning artifact now that the public roadmap document is gone
(it was always publicly readable — the repository is public; the link only causes
it to be read). And its concrete prepaid balance and development-spend figures
come out of the Slice 38 text: the allowance lives in code, which is where it
matters, and there is no reason to advertise the size of the demo budget.

The README carries the live deployment URL near the top and two or three
screenshots — the tree with an editor, a canvas, and the assistant panel —
committed under the documentation assets directory. No deployment URL currently
appears anywhere in the repository, so it must come from the author. Screenshots
must be captured after the upgrade affordances and roadmap surfaces are gone, so
they show the product as it ships.

The seeded dev credentials already in the README stay, but must be clearly marked
as local seed data so they do not read as leaked secrets.

English only, consistent with the rest of the repository's documentation.

## Acceptance criteria

- [ ] The first screen of the README states what Mellon is, what it does and the
      stack
- [ ] One line explains that it is not a commercial product and links the
      direction-change anchor in the internal roadmap
- [ ] The full argument is not duplicated into the README
- [ ] Setup instructions are present, complete and reachable under a "Running
      locally" section
- [ ] The live deployment URL appears near the top
- [ ] Two or three screenshots are committed under the documentation assets
      directory and render in the README, showing the shipping UI with no upgrade
      affordances
- [ ] The prepaid balance and development-spend figures are removed from the
      roadmap's Slice 38 text
- [ ] Seeded dev credentials are labelled as local seed data
- [ ] The README is English only
- [ ] Typecheck, tests and lint pass across the monorepo

## Blocked by

- Promissory copy pass (requires two inputs from the author: the deployment URL,
  and whether the author supplies the screenshots or they are captured against
  the deployment)
