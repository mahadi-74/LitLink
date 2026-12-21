---
name: LitLink
description: Sunlit modern neighborhood library catalog anchored by Library Cobalt Blue, Merriweather serif headings, and Source Sans 3 clarity.
colors:
  library-cobalt: "#2563eb"
  cobalt-deep: "#1d4ed8"
  cobalt-wash: "#eff6ff"
  catalog-white: "#ffffff"
  shelf-tint: "#f9fafb"
  cover-well: "#f3f4f6"
  catalog-ink: "#111827"
  reading-slate: "#4b5563"
  catalog-rule: "#e5e7eb"
  input-edge: "#d1d5db"
  available-emerald: "#047857"
  available-tint: "#ecfdf5"
  pending-amber: "#b45309"
  pending-tint: "#fffbeb"
  alert-crimson: "#dc2626"
  alert-tint: "#fef2f2"
typography:
  display:
    fontFamily: "\"Merriweather\", Georgia, serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.16
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "\"Merriweather\", Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  title:
    fontFamily: "\"Merriweather\", Georgia, serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "0em"
  body:
    fontFamily: "\"Source Sans 3\", system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "\"Source Sans 3\", system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.01em"
rounded:
  sm: "8px"
  md: "12px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "48px"
  section: "64px"
components:
  button-primary:
    backgroundColor: "{colors.library-cobalt}"
    textColor: "{colors.catalog-white}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-deep}"
  button-secondary:
    backgroundColor: "{colors.catalog-white}"
    textColor: "{colors.catalog-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.shelf-tint}"
  badge-pill:
    backgroundColor: "{colors.cobalt-wash}"
    textColor: "{colors.cobalt-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  card-book:
    backgroundColor: "{colors.catalog-white}"
    textColor: "{colors.catalog-ink}"
    rounded: "{rounded.md}"
    padding: "16px"
  input-field:
    backgroundColor: "{colors.catalog-white}"
    textColor: "{colors.catalog-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
  nav-header:
    backgroundColor: "{colors.catalog-white}"
    textColor: "{colors.catalog-ink}"
    height: "68px"
    padding: "0px 24px"
  dialog-surface:
    backgroundColor: "{colors.catalog-white}"
    textColor: "{colors.catalog-ink}"
    rounded: "{rounded.md}"
    padding: "24px"
  toast-surface:
    backgroundColor: "{colors.catalog-ink}"
    textColor: "{colors.catalog-white}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
---

# Design System: LitLink

## Overview

**Creative North Star: "The Modern Neighborhood Library Catalog"**

LitLink sits alongside trusted book-discovery platforms like **Libby / OverDrive**, **Bookshop.org**, and **StoryGraph**: bright, immediately scannable, and designed around real physical books rather than decorative startup chrome. Alternating bands of crisp Catalog White (`#ffffff`) and cool Shelf Tint (`#f9fafb`) separate discovery search, the live community shelf, curated picks, and editorial explanations without heavy boxes or visual fatigue.

Classic `Merriweather` serif headings lend bookish credibility to titles and section headers, while `Source Sans 3` keeps search controls, filter pills, lending terms, and chat threads effortless to scan on desktop and mobile. Library Cobalt Blue (`#2563eb`) clearly marks every primary borrow, search, and sign-in action, while book covers supply the organic color across the catalog. LitLink rejects sterile monochrome SaaS templates, cluttered classified-ad density, fake metrics, and online shopping-cart language because every exchange and fee happens offline in person.

**Key Characteristics:**
- Daylight Catalog White and Shelf Tint alternating bands where book covers stand out cleanly.
- `Merriweather` serif display and book titles paired with `Source Sans 3` UI clarity.
- Single unmistakable Library Cobalt (`#2563eb`) action voice across search, borrow/buy/claim, and active filter states.
- Hairline-divided editorial sections (`How LitLink Works` and `Our Story & Core Beliefs`) instead of repetitive icon-card grids or nested boxes.

## Colors

A clean, high-contrast library daylight palette grounded in white and slate neutrals, anchored by Library Cobalt Blue for interactive actions and restrained semantic states.

### Primary
- **Library Cobalt** (`#2563eb`): Primary interactive fills (`Search Books`, `Borrow`, `Buy`, `Claim`, `Sign In`, active mode pills), brand emblem fill, keyboard focus rings (`2px` offset ring), input caret, and active nav underline.
- **Cobalt Deep** (`#1d4ed8`): Hover state on Library Cobalt buttons, high-contrast badge text on Cobalt Wash, and secondary text links (`+ List a Book`, `Distance & price filters`).
- **Cobalt Wash** (`#eff6ff`): Soft blue wash backing sharing-mode badges (`Free Lend`, `Paid Lend · ৳X`, `For Sale · ৳X`, `Giveaway`), numbered workflow badges, and icon circles.

### Neutral
- **Catalog White** (`#ffffff`): Primary page canvas, sticky top bar (`95%` translucent white over backdrop blur), book cards, modal sheets, and secondary button fills.
- **Shelf Tint** (`#f9fafb`): Alternating full-width section band (`Hero`, `Featured Community Picks`, `Our Story & Core Beliefs`), resting form inputs, and scrollbar track.
- **Cover Well** (`#f3f4f6`): Uncropped book-cover letterbox backdrop and neutral inactive surface fills.
- **Catalog Ink** (`#111827`): Primary headings, book titles, active navigation labels, dark footer ground, and toast surface.
- **Reading Slate** (`#4b5563`): Secondary body copy, author bylines, metadata labels, and timestamps—exceeding WCAG AA (`≥ 7:1` on Catalog White).
- **Catalog Rule** (`#e5e7eb`): Structural `1px` borders framing cards, section seams, and hairline dividers.
- **Input Edge** (`#d1d5db`): Resting borders on text inputs, outlined buttons (`Message`, `Cancel`), and filter pills.

### Semantic
- **Available Emerald** (`#047857`) on **Available Tint** (`#ecfdf5`): Approved availability, confirmed returns, completed reading goals, and positive save confirmations.
- **Pending Amber** (`#b45309`) on **Pending Tint** (`#fffbeb`): Pending admin approval badges, awaiting-owner requests, and geocoding warnings.
- **Alert Crimson** (`#dc2626`) on **Alert Tint** (`#fef2f2`): API error recovery cards, validation feedback, rejected requests, and destructive action confirmations.

### Named Rules
**The Unified Action Voice Rule.** Reserve Library Cobalt (`#2563eb`) for primary actions, active navigation/filter states, and sharing-mode badges; keep secondary actions (`Message`, `Cancel`, `Reset`) in Catalog White (`#ffffff`) framed by Input Edge (`#d1d5db`) so the primary call to action is never ambiguous.

**The Reading-Slate Floor Rule.** Never set readable body copy, metadata labels, or timestamps lighter than Reading Slate (`#4b5563`) on light surfaces, or lighter than `#d1d5db` on the dark Catalog Ink footer.

## Typography

**Display / Title Font:** `Merriweather` (`700`, `900`), falling back to `Georgia, serif`. Gives hero headlines, section titles, and community book titles warm library authority without ornament.

**Body / UI Font:** `Source Sans 3` (`400`, `500`, `600`, `700`), falling back to `system-ui, sans-serif`. Open counters and crisp tabular numerals (`tabular-nums`) keep filters, prices, distances, and chat messages clear at compact sizes.

### Hierarchy
- **Display** (`Merriweather` `700`, `2.75rem` / `44px` desktop, `1.875rem` mobile, `1.16` line-height, `-0.02em` tracking): Reserved for the Home opening headline (`Turn Your Network Into a Shared Library`).
- **Headline** (`Merriweather` `700`, `1.5rem`–`1.875rem`, `1.25` line-height, `-0.015em` tracking): Major section and page headings (`Available in your community`, `Featured Community Picks`, `How LitLink Works`, `Our Story & Core Beliefs`, `Search & Discover`).
- **Title** (`Merriweather` `700`, `1rem`–`1.125rem`, `1.35` line-height): Book card titles (2-line clamp) and dialog headings.
- **Body** (`Source Sans 3` `400`, `0.9375rem`–`1rem`, `1.6` line-height): Search inputs, editorial copy (`≤ 65ch`), chat messages, and step descriptions.
- **Label** (`Source Sans 3` `600`, `0.75rem`–`0.875rem`, `1.3` line-height): Sharing-mode badges, filter pills, tabular prices/distances, and button labels.

### Named Rules
**The Balanced Heading Rule.** Apply `text-wrap: balance` to all `h1`, `h2`, and `h3` elements and `text-wrap: pretty` to multi-line descriptions so desktop and mobile copy breaks cleanly without single-word stragglers.

## Layout

LitLink centers content on a `1152px` (`max-w-6xl`) container with `16px` mobile / `24px` desktop outer padding, alternating full-bleed `Catalog White` and `Shelf Tint` horizontal bands separated by `1px` `Catalog Rule` hairlines.

- **First-Viewport Architecture:** `68px` sticky header (`LitLink` logo/name as clickable Home link, zero redundant `Home` nav item) + rotating compressed `.webp` editorial Hero Banner Carousel (`~48–51 KB` each, Pause/Play toggle, Prev/Next, keyboard arrows, `touch-pan-y` swipe) + integrated live search & sharing-mode filter dock so the top row of `Available in your community` book cards starts right below the hero.
- **Catalog Grid:** 1 column on mobile (`390px`), 2 columns at `640px`, and 3 columns at `1024px+` with `24px` gutters and equal-height cards across both Home and `Search & Discover`.
- **Editorial Sections:** `How LitLink Works` uses a hairline-ruled 6-step numbered `<ol>` grid (zero boxed cards); `Our Story & Core Beliefs` uses a 12-column editorial split pairing the motto quote with a hairline-divided 3-pillar list.
- **Cross-App Consistency:** Every surface—Home, `Search & Discover`, `Messages`, `Reading Journey`, `Admin Panel`, `Auth`, `ProfileModal`, and `NotificationsDropdown`—shares the same `Merriweather` + `Source Sans 3`, Library Cobalt (`#2563eb`), `gray-*` neutral, `rounded-xl`/`rounded-lg`, and `shadow-resting`/`shadow-overlay` tokens (mapped to `:root` CSS variables in `tailwind.config.js`).

## Elevation & Depth

LitLink relies on crisp `1px` `Catalog Rule` (`#e5e7eb`) borders and alternating daylight bands (`#ffffff` vs `#f9fafb`), reserving soft shadows for subtle card separation, interactive hover lift, and floating overlays.

**Shadow Vocabulary:**
- **Resting (`0 1px 2px rgba(17, 24, 39, 0.05)`):** Sticky header, resting book cards, search bar, and buttons.
- **Interactive Lift (`0 10px 24px -8px rgba(17, 24, 39, 0.12)`):** Hover elevation on `BookCard`, paired with border tightening (`#d1d5db`).
- **Floating Overlay (`0 20px 40px -12px rgba(17, 24, 39, 0.20)`):** Modals, confirmation dialogs, notifications dropdown, mobile menu drawer, and toast notifications over a `rgba(17, 24, 39, 0.45)` blurred scrim.

### Named Rules
**The Flat-Interior Rule.** Never nest bordered cards inside another bordered card; separate sub-items (such as `Our Story` pillars or `ProfileModal` exchange rows) with `1px` `Catalog Rule` hairline dividers.

## Shapes

Structured, approachable library geometry avoids oversized pill bloat on core controls:
- **Buttons, Inputs & Small Icon Wells (`8px` radius):** Primary/secondary buttons, brand mark, and pillar icon badges.
- **Cards, Search Shell, Modals & Toasts (`12px` radius):** `BookCard`, hero search container, Featured spotlight spread, dialogs, and toast notifications.
- **Filter Pills & Status Badges (`9999px` pill radius):** Sharing-mode filter chips, transaction pills, and numbered workflow step circles.

Book covers render uncropped (`object-contain`) inside uniform `176px` (`h-44`) `Cover Well` containers with an animated shimmer while loading and a crisp open-book fallback if no cover exists or an external image fails.

## Components

### Primary & Secondary Buttons
Crisp `8px` rectangular actions with tactile press compression (`active:scale-[0.98]`).
- **Primary (`button-primary`):** Library Cobalt (`#2563eb`) fill, Catalog White (`#ffffff`) `600` SemiBold text, `10px 20px` padding, resting shadow. Hover shifts to Cobalt Deep (`#1d4ed8`); focus renders a `2px` `#2563eb` ring with `2px` offset.
- **Secondary (`button-secondary`):** Catalog White (`#ffffff`) fill, `1px solid #d1d5db` border, Catalog Ink (`#111827`) text, `10px 16px` padding. Hover washes to Shelf Tint (`#f9fafb`) with darkened border.

### Book Card (Signature Component)
Structured `12px` catalog tile unifying cover art, verified sharing terms, and instant borrow/chat actions.
- **Anatomy:** `176px` `Cover Well` (`#f3f4f6`) with shimmer-to-fade cover image or open-book fallback; `16px` body padding; top row pairing a Cobalt Wash transaction badge (`Free Lend`, `Paid Lend · ৳X`, `For Sale · ৳X`, `Giveaway`) with genre; `Merriweather` bold title and `Source Sans 3` author; hairline-separated `Owner`, `Neighborhood` (falling back to `Coordinate via chat`), `Condition`, and optional `Distance`; full-width `Borrow`/`Buy`/`Claim` (Library Cobalt) + `Message` (white bordered) button row.

### Inline Hero Search & Filter Pills
Working discovery bar right in the opening fold (`rounded-xl`, white surface, `#d1d5db` border, blue focus halo) combining live keyword filtering with one-click sharing-mode pills (`All Books`, `Free Lend`, `Paid Lend`, `For Sale`, `Giveaway`) and a link to full km-radius search.

### Featured Community Picks Spread
Single flat `12px` white spotlight card (`md:grid-cols-12`) pairing a large uncropped cover well on the left with full metadata, Borrow/Message actions, and offline-handoff notice on the right, paired with a 6-item direct-pick thumbnail strip below and Prev/Next keyboard controls.

### Photo Gallery Lightbox (`PhotoGalleryModal`) & Dialog Accessibility (`useDialogA11y`)
- **Multi-Photo Lightbox:** Clicking any book cover on `BookCard`, `Featured Community Picks`, `AdminPanel`, or `ProfileModal` opens a portaled `PhotoGalleryModal` to inspect all 1–5 compressed WebP photos with `1 / N` counter, Prev/Next buttons, arrow-key navigation, touch swipe, and a thumbnail strip.
- **Shared Dialog Standard:** `AddBookModal`, `ProfileModal`, `ConfirmDialog`, and `PhotoGalleryModal` all share `useDialogA11y` for reference-counted body scroll-lock, cyclic `Tab` focus trapping, `Escape` dismissal, and focus restoration—depending strictly on `[isOpen]` so parent re-renders never steal focus.
- **Reduced Motion:** `prefers-reduced-motion: reduce` disables smooth scrolling and vestibular slide/scale entrance animations while preserving `120ms` color/opacity feedback and loading spinners.

### Sticky Navigation & Dark Footer
- **Header (`nav-header`):** `68px` translucent white bar (`border-b border-gray-200`), Cobalt Blue open-book emblem + clickable `LitLink` home link, centered text links with `2px` Cobalt bottom underline on active tab, right `+ List a Book` and Cobalt `Sign In` (always visible on mobile & desktop).
- **Footer:** Deep Catalog Ink (`#111827`) surface with Cobalt emblem, working navigation links, `#d1d5db` Community Guidelines stating admin moderation and offline in-person handoffs, and the core motto.

## Do's and Don'ts

### Do:
- **Do** keep the opening hero compact so the top row of `Available in your community` book cards and their `Borrow` / `Message` CTAs appear cleanly inside the `1440×900` first viewport.
- **Do** keep sharing-mode terminology identical across hero filter pills and `BookCard` badges (`Free Lend`, `Paid Lend · ৳X`, `For Sale · ৳X`, `Giveaway`).
- **Do** provide a subtle pulse placeholder + fade-in on `onLoad` and a clean open-book fallback on `onError` for every user-uploaded book cover.
- **Do** confirm borrow, buy, and claim requests through an accessible `ConfirmDialog` explaining offline in-person handoff and settlement.
- **Do** theme scrollbars, selection highlights, carets, underline offsets, and focus rings from the Library Cobalt & Slate palette.

### Don't:
- **Don't** place eyebrow/kicker pills above headings or build 6-box repetitive icon-card grids for prose steps.
- **Don't** nest bordered cards inside another bordered card; use `1px solid #e5e7eb` hairline dividers instead.
- **Don't** reintroduce old `zinc-*` or `indigo-*` tokens or `Plus Jakarta Sans` alongside the new `Merriweather` + `Source Sans 3` Library Cobalt system.
- **Don't** display `"Not set"` for missing neighborhoods on cards; use `"Coordinate via chat"` consistently.
- **Don't** invent phantom links (`Pricing`, `Careers`, `FAQ`), fake user metrics, testimonials, or online-checkout promises.
