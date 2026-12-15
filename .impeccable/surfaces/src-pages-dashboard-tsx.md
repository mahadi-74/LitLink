---
version: 1
slug: "src-pages-dashboard-tsx"
primary_target: "src/pages/Dashboard.tsx"
related_targets: ["src/components/BookCard.tsx","src/components/Footer.tsx"]
---

# Surface Brief: Home Page (`src/pages/Dashboard.tsx`)

- **Scope:** Home page (`#home`) plus shared LitLink visual shell (`header`, `Footer`, `BookCard`, global tokens, and replacement `DESIGN.md`).
- **Mode:** `Persuade`
- **Audience:** Local neighborhood readers, students, and book owners deciding in the first screen whether real books they want are available nearby and trustworthy to borrow or share.
- **Job:** Present live admin-approved community books immediately in the opening viewport with working inline search and sharing-mode filters, highlight curated Featured Picks, explain the 6-step offline local exchange flow clearly, and anchor LitLink's sharing mission and motto.
- **Proof:** Real PostgreSQL book listings with cover photography, sharing terms (`Free Lend`, `Paid Lend`, `For Sale`, `Giveaway`), neighborhood metadata, upfront offline-handoff confirmation dialog, and mandatory admin moderation notice.
- **Constraints:** Offline in-person handoffs and settlement only; mandatory admin approval before public visibility; global/USD (`$`); zero phantom links, testimonials, or fake metrics; keep all live functionality working (`Borrow/Buy/Claim`, `Message`, `List a Book`, `Featured` showcase, `How It Works`, `Our Story & Core Beliefs`, and the motto *"Books are meant to be shared, not stored. Knowledge grows when it moves."*).

## Direction contract

- **THESIS:** LitLink's Home page is a sunlit, trustworthy modern neighborhood library catalog (sitting alongside Libby / OverDrive, Bookshop.org, and StoryGraph) that puts real live books and instant search directly in the first viewport—refusing both sterile monochrome SaaS templates and cluttered classifieds.
- **OWN-WORLD:** Crisp white (`#ffffff`) and cool daylight band (`#f9fafb`) grounds, deep slate ink (`#111827`), `#4b5563` secondary reading slate, `#e5e7eb` hairline dividers, Library Cobalt Blue (`#2563eb` / `#1d4ed8` hover / `#eff6ff` wash) primary actions and badges, `Merriweather` bold serif display paired with `Source Sans 3` UI sans, and `12px` structured cards with `8px` action controls.
- **STORY:** A visitor immediately understands LitLink is a real neighborhood lending library, filters or searches live approved books right from the hero, clicks `Borrow`/`Buy`/`Claim` or `Message` with clear offline-handoff trust, and learns the 6-step local return flow and sharing ethos below.
- **FIRST VIEWPORT:** `68px` crisp white single-row header (`LitLink` cobalt emblem, centered links, cobalt `Sign In`); compact centered `#f9fafb` search hero (`Merriweather` `44px` headline, prominent motto subtitle, working live search bar with cobalt `Search Books` button and one-click sharing-mode filter pills); top row of the live 3-column `Available in your community` book grid visible directly below the hero fold.
- **FORM:** Category standard (`canon`, `.impeccable/mocks/decision/canon.html`, standing exit chosen by user at Libby / OverDrive, Bookshop.org, and StoryGraph craft bar), `seed:fd70a2db40d82765`.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
