---
name: LitLink
description: Quiet paper-and-ink neighborhood library interface anchored by Charcoal Ink and a single Bookmark Indigo accent.
colors:
  charcoal-ink: "#18181b"
  charcoal-hover: "#27272a"
  bookmark-indigo: "#4f46e5"
  bookmark-wash: "#eef2ff"
  paper-tint: "#fafafa"
  crisp-leaf: "#ffffff"
  soft-folio: "#f4f4f5"
  ledger-hairline: "#e4e4e7"
  slate-ash: "#52525b"
  stone-caption: "#71717a"
  meadow-emerald: "#059669"
  meadow-tint: "#ecfdf5"
  ochre-amber: "#b45309"
  ochre-tint: "#fffbeb"
  crimson-alert: "#dc2626"
  crimson-tint: "#fef2f2"
typography:
  display:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "3.75rem"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "\"Plus Jakarta Sans\", sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.02em"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "32px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "48px"
  section: "80px"
components:
  button-primary:
    backgroundColor: "{colors.charcoal-ink}"
    textColor: "{colors.crisp-leaf}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.charcoal-hover}"
  button-secondary:
    backgroundColor: "{colors.crisp-leaf}"
    textColor: "{colors.charcoal-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
  button-secondary-hover:
    backgroundColor: "{colors.soft-folio}"
  button-card-primary:
    backgroundColor: "{colors.charcoal-ink}"
    textColor: "{colors.crisp-leaf}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-card-secondary:
    backgroundColor: "{colors.crisp-leaf}"
    textColor: "{colors.charcoal-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
  badge-pill:
    backgroundColor: "{colors.bookmark-wash}"
    textColor: "{colors.bookmark-indigo}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  card-book:
    backgroundColor: "{colors.crisp-leaf}"
    textColor: "{colors.charcoal-ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  input-field:
    backgroundColor: "{colors.paper-tint}"
    textColor: "{colors.charcoal-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
  nav-header:
    backgroundColor: "{colors.crisp-leaf}"
    textColor: "{colors.charcoal-ink}"
    padding: "14px 24px"
  dialog-surface:
    backgroundColor: "{colors.crisp-leaf}"
    textColor: "{colors.charcoal-ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
  toast-surface:
    backgroundColor: "{colors.charcoal-ink}"
    textColor: "{colors.crisp-leaf}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
---

# Design System: LitLink

## Overview

**Creative North Star: "The Neighborhood Reading Room"**

LitLink looks and feels like a sunlit neighborhood reading room where the books themselves supply the visual richness and the furniture stays calm, honest, and easy to navigate. Crisp paper surfaces, deep charcoal ink, and fine ledger borders frame every listing so cover photography, titles, authors, and local distance stand out immediately without competing against decorative chrome.

A single bookmark-indigo spark marks focus states, active navigation highlights, and featured editorial emphasis—never turning the app into a noisy promotional storefront. Because physical book exchanges and any lending or sale fees happen offline in person between neighbors, the interface prioritizes clarity, verification, and low-friction human coordination over e-commerce urgency. LitLink explicitly rejects noisy marketplace banners, neon gradients, dark-mode SaaS glow, fake social proof badges, and cluttered classified-ad density.

**Key Characteristics:**
- Paper-and-ink daylight palette where book covers carry color and UI surfaces remain neutral.
- Hairline borders and quiet tonal stepping carry layout hierarchy instead of heavy drop shadows.
- Tactile pill buttons for page-level actions paired with calm, structured rectangular cards and controls.
- Plain-language status cues that reflect real database states (moderation approval, availability, offline handoff, and return confirmation).

## Colors

A disciplined daylight palette of warm-neutral paper and deep charcoal ink, punctuated by a single editorial indigo accent and restrained semantic status colors.

### Primary
- **Charcoal Ink** (`#18181b`): Primary interactive fills (buttons, active tabs, outbound chat bubbles, brand emblem) and primary headline/body ink on light surfaces.
- **Charcoal Hover** (`#27272a`): Hover and pressed feedback on Charcoal Ink buttons and dark surface controls.
- **Bookmark Indigo** (`#4f46e5`): Singular chromatic accent for hero emphasis (`Shared Library`), keyboard focus rings (`2px` offset ring), input carets, active filter sliders, and verified reading-room highlights.
- **Bookmark Wash** (`#eef2ff`): Soft indigo surface tint backing transaction-mode badges (`Free Lend`, `Paid Lend`, `For Sale`, `Giveaway`) and highlighted icon containers.

### Neutral
- **Paper Tint** (`#fafafa`): Page canvas background and resting input field fill so white cards separate cleanly without shadow clutter.
- **Crisp Leaf** (`#ffffff`): Primary elevated card surface, sticky navigation bar (`85%` translucent white over backdrop blur), modal sheets, and secondary button fills.
- **Soft Folio** (`#f4f4f5`): Secondary surface wells, cover-photo letterbox backdrops, disabled control fills, and subtle hover washes on light surfaces.
- **Ledger Hairline** (`#e4e4e7`): Structural `1px` borders framing cards, inputs, tables, and hairline dividers between content pillars.
- **Slate Ash** (`#52525b`): Secondary body copy, card author bylines, step descriptions, timestamps, and metadata labels—maintaining WCAG AA contrast (`≥ 4.5:1`) on both Paper Tint and Crisp Leaf.
- **Stone Caption** (`#71717a`): Sparingly used for placeholder text inside unfilled inputs and low-priority inactive icons; never used for critical metadata or helper instructions under `14px`.

### Semantic
- **Meadow Emerald** (`#059669`) on **Meadow Tint** (`#ecfdf5`): Approved listings, active availability, completed reading targets, and positive save confirmations.
- **Ochre Amber** (`#b45309`) on **Ochre Tint** (`#fffbeb`): Pending admin moderation notices, unverified geocode warnings, and awaiting-approval request badges.
- **Crimson Alert** (`#dc2626`) on **Crimson Tint** (`#fef2f2`): API connection failures, validation messages, rejected requests, and destructive action confirmations (such as rejecting or deleting a listing).

### Named Rules
**The Cover-Carries-Color Rule.** Keep UI chrome strictly in Paper Tint, Crisp Leaf, Charcoal Ink, and Ledger Hairline so community book covers remain the dominant chromatic focal point on every grid and carousel. Limit Bookmark Indigo to at most one hero phrase, keyboard focus indicators, and small semantic badges per viewport.

**The Slate Floor Rule.** Never set readable helper text, timestamps, step labels, or captions lighter than Slate Ash (`#52525b`) on light surfaces, or lighter than `#d4d4d8` on the dark Charcoal Ink footer. Every piece of real user information must pass `4.5:1` contrast without squinting.

## Typography

**Display / Body / Label Fonts:** `Plus Jakarta Sans`, falling back to system `sans-serif`. Geometric clarity and open counters keep both editorial headlines and compact catalog metadata legible on desktop and mobile screens without decorative flourish.

### Hierarchy
- **Display** (`800` ExtraBold, `3.75rem` desktop / `2.25rem` mobile, `1.08` line-height, `-0.025em` tracking): Reserved strictly for the Home hero headline (`Turn Your Network Into a Shared Library`) with balanced wrapping (`text-wrap: balance`).
- **Headline** (`700` Bold, `1.875rem`, `1.2` line-height, `-0.02em` tracking): Page and major section headings (`Search & Discover`, `How It Works`, `Our Story & Core Beliefs`, `Admin Panel`).
- **Title** (`700` Bold, `1.125rem`, `1.35` line-height, `-0.01em` tracking): Book titles on cards, modal headers, conversation peer names, and Reading Journey goal titles.
- **Body** (`400` Regular, `0.9375rem`–`1rem`, `1.6` line-height, `0em` tracking): Explanatory copy, chat messages, confirmation dialog details, and editorial paragraphs constrained to a comfortable reading measure (`≤ 42rem` / ~65 characters).
- **Label** (`600` SemiBold, `0.75rem`–`0.875rem`, `1.3` line-height, `0.02em` tracking): Form labels, transaction badges, condition metadata, tabular prices/dates (`tabular-nums`), and compact button text.

### Named Rules
**The Balanced Heading Rule.** Apply `text-wrap: balance` to all `h1`, `h2`, and `h3` elements and `text-wrap: pretty` to multi-line marketing or empty-state paragraphs so mobile and desktop lines break evenly without single-word orphans.

**The Strict Outline Rule.** Maintain sequential heading hierarchy (`h1 → h2 → h3`) on every screen; never skip heading levels or add decorative pill kickers above major section titles.

## Layout

LitLink uses a centered single-column editorial spine (`max-width: 1152px` / `max-w-6xl`) with responsive outer gutters (`16px` on mobile, `24px` on `sm` `640px` and above) and generous vertical breathing room (`48px`–`80px` between major Home sections).

- **Responsive Breakpoints:** Mobile-first base (`< 640px`), Small (`640px` — expanded padding and side-by-side button rows), Medium (`768px` — 2-column book grids, 3-column filter bars, split-pane Messages master/detail, and horizontal navigation), and Large (`1024px` — 3-column community book grids and 3-column How It Works matrix).
- **Book Catalog Grid:** 1 column on mobile (`390px`), 2 columns at `768px`, and 3 columns at `1024px+` with uniform `24px` gutters and full-height flex cards so action rows align cleanly across every row.
- **Messages Workspace:** Stacked single-pane view on mobile (toggling between thread list and active chat with a dedicated header Back button) transitioning to a 2-column master/detail layout (`320px` conversation rail + flexible chat column) at `768px+`.
- **Spacing Rhythm:** Built on an `8px` spatial grid (`4px` micro gaps, `8px` compact stacks, `16px` field groups, `24px` card interiors and grid gutters, `48px`–`80px` section breaks).

## Elevation & Depth

LitLink follows **Quiet Bordered Surfaces**: structural hierarchy comes from crisp `1px` Ledger Hairline (`#e4e4e7`) borders and tonal stepping (`Paper Tint` canvas `#fafafa` → `Crisp Leaf` card `#ffffff` → `Soft Folio` inset `#f4f4f5`) rather than layered drop shadows. Shadows appear only as a subtle ambient cue on sticky navigation, interactive card hover lift, floating dropdowns, and modal overlays.

**Shadow Vocabulary:**
- **Resting Hairline (`0 1px 2px rgba(24, 24, 27, 0.05)`):** Sticky top bar, resting secondary buttons, and inbound chat bubbles to separate crisp white surfaces gently from Paper Tint.
- **Interactive Lift (`0 8px 24px -6px rgba(24, 24, 27, 0.08)`):** Hover elevation on book cards and workflow step cards, paired with subtle border darkening (`#d4d4d8`).
- **Floating Overlay (`0 20px 40px -12px rgba(24, 24, 27, 0.18)`):** Notifications dropdown, accessible confirmation dialogs, profile/add-book modals, and floating toast notifications over a blurred dark scrim (`rgba(24, 24, 27, 0.45)`).

### Named Rules
**The Flat-Interior Rule.** Never nest bordered or shadowed cards inside another bordered card. When a card contains multiple sub-items (such as About Us pillars or Exchange request rows), separate them with hairline dividers (`1px solid #e4e4e7`) and generous padding instead of inner boxes.

## Shapes

Corner geometry steps predictably from tight functional controls to soft editorial containers so each element signals its interactive scale at a glance:

- **Brand Emblem & Small Icon Wells (`8px` radius):** Square `BookOpen` logo mark, step icon badges, and compact tag buttons.
- **Controls, Inputs & Card Actions (`12px` radius):** Text inputs, custom-chevron `<select>` menus, chat bubbles (`16px` with `6px` tail corner), and paired card action buttons (`Borrow` / `Message`).
- **Cards, Modals & Error Panels (`16px` radius):** Book cards, How It Works cards, Search filter sheet, Profile/Add Book modals, and Confirmation dialogs.
- **Editorial Feature Containers (`32px` radius):** Large single-surface narrative blocks like the `Our Story & Core Beliefs` panel.
- **Navigation & Hero CTAs (`9999px` pill radius):** Primary/Secondary hero buttons, header `Sign In` / `+ List a Book` triggers, and status/transaction badges.

All book cover containers clip cleanly inside the card's top radius (`overflow: hidden`) while keeping the book cover image uncropped (`object-fit: contain`) over a Soft Folio letterbox so full titles and cover art never slice off.

## Components

### Primary & Secondary Buttons
Tactile, high-contrast triggers that pair pill shapes for page-level actions with `12px` rounded rectangles inside dense cards and forms.
- **Primary Pill (`button-primary`):** Full pill (`9999px`), Charcoal Ink (`#18181b`) fill, Crisp Leaf (`#ffffff`) `600` SemiBold text, `12px 24px` padding (`10px 20px` in compact header slots). Hover shifts to Charcoal Hover (`#27272a`); focus displays a `2px` Bookmark Indigo ring with `2px` offset; active compresses smoothly (`scale(0.98)`); disabled drops to `50%` opacity with `not-allowed` cursor.
- **Secondary Pill (`button-secondary`):** Full pill (`9999px`), Crisp Leaf (`#ffffff`) fill with `1px solid #e4e4e7` border and Charcoal Ink text, `12px 24px` padding. Hover washes to Soft Folio (`#f4f4f5`) with `#d4d4d8` border; shares the exact Bookmark Indigo focus ring.

### Book Card (Signature Component)
Calm, upright catalog tile that guarantees every listing is legible at a glance—whether or not the owner uploaded a cover photo.
- **Anatomy:** Crisp Leaf (`#ffffff`) surface, `16px` radius, `1px solid #e4e4e7` border, and `20px` body padding. Top media well (`208px` standard / `176px` compact) uses Soft Folio (`#f4f4f5`) to display `object-contain` cover photography or a clean open-book fallback icon.
- **Content Hierarchy:** Always displays book **title** (`Title` scale, 2-line clamp) and **author** (`by Author`, Slate Ash) below the cover well; pairs a Bookmark Wash transaction badge (`Free Lend`, `Paid Lend · $X`, `For Sale · $X`, `Giveaway`) with formatted condition (`New`, `Good`, `Fair`, `Poor`) and optional `X.X km away` proximity pill.
- **Action Hierarchy:** Full-width bottom action row gives the primary request verb (`Borrow`, `Buy`, `Claim`) a solid Charcoal Ink fill (`button-card-primary`, `12px` radius) and pairs it with a crisp white outlined `Message` button (`button-card-secondary`, `12px` radius). Hover lifts the card subtly with Interactive Lift shadow; own listings replace actions with a muted `Your listing` footer note.

### Status & Transaction Badges
Compact pills (`9999px`, `4px 10px` padding, `12px` `600` SemiBold) that translate raw backend enums into plain neighborhood language.
- **Transaction Mode:** Bookmark Wash (`#eef2ff`) fill with Bookmark Indigo (`#4f46e5`) text (`Free Lend`, `Paid Lend`, `For Sale`, `Giveaway`).
- **Availability / Approved:** Meadow Tint (`#ecfdf5`) fill with Meadow Emerald (`#059669`) text (`Available`, `Approved`, `Returned`).
- **Pending Moderation / Request:** Ochre Tint (`#fffbeb`) fill with Ochre Amber (`#b45309`) text (`Pending Approval`, `Pending`).
- **Error / Rejected:** Crimson Tint (`#fef2f2`) fill with Crimson Alert (`#dc2626`) text (`Rejected`).

### Form Inputs & Custom Selects
Quiet, touch-friendly controls built on Paper Tint fills that step up to Crisp Leaf focus clarity.
- **Anatomy:** `12px` radius, `10px 14px` padding, Paper Tint (`#fafafa`) fill, `1px solid #e4e4e7` border, Charcoal Ink text (`15px`), and explicit `<label htmlFor>` above (`13px` `600` SemiBold).
- **Custom Selects:** Always pair native `<select appearance-none>` with an explicit right-aligned `ChevronDown` SVG (`16px`, Slate Ash) and `36px` right padding so affordance never disappears.
- **States:** Focus switches background to Crisp Leaf (`#ffffff`), border to Bookmark Indigo (`#4f46e5`), and applies the `2px` indigo focus ring; error states highlight with Crimson Alert border and an inline helper note below; disabled sliders/inputs reduce opacity to `55%` with an explanatory inline caption (e.g., *"Enter a location to enable distance filtering."*).

### Sticky Navigation & Honest Footer
Single-row daylight header anchored by a high-contrast dark Charcoal Ink footer.
- **Top Navigation (`nav-header`):** Sticky (`top: 0`, `z-40`), `85%` Crisp Leaf over `backdrop-filter: blur(12px)`, `1px` bottom Ledger Hairline, and Resting Hairline shadow. Left clickable brand mark (`LitLink` + `BookOpen` emblem), centered text links with `aria-current="page"` bold active state, and right-aligned utility controls (`Sign In` visible on mobile and desktop; bell notification dropdown, profile avatar trigger, and mobile drawer toggle).
- **Footer:** Charcoal Ink (`#18181b`) surface with `#e4e4e7` links, `#d4d4d8` secondary text, and strictly real navigation links (`Home`, `Search & Discover`, `How It Works`, `About Us`) alongside an honest Community Guidelines notice explaining admin moderation and offline handoffs.

### Accessible Dialogs & Actionable Toasts
Focused overlays that prevent accidental exchanges and confirm every state change without native browser alerts.
- **Confirmation & Form Dialogs (`dialog-surface`):** Centered `16px` Crisp Leaf card (`max-width: 448px`–`560px`, `24px` padding, Floating Overlay shadow) over a `rgba(24, 24, 27, 0.45)` backdrop with `role="dialog"`, `aria-modal="true"`, Escape-key dismissal, and backdrop-click dismissal. Pre-request confirmations always state clearly that pickup and any payment happen offline in person.
- **Notification Toast (`toast-surface`):** Bottom-right floating Charcoal Ink bar (`12px` radius, `12px 16px` padding, `role="status"`, `aria-live="polite"`) displaying concise confirmation copy plus an optional inline quick action (such as `Message owner`) and a close button.

## Do's and Don'ts

### Do:
- **Do** always display book title and author below every cover well in `BookCard`, even when a high-resolution cover photo is loaded.
- **Do** give the primary transaction verb (`Borrow`, `Buy`, `Claim`) the solid Charcoal Ink (`#18181b`) fill and keep secondary `Message` actions in Crisp Leaf (`#ffffff`) with a `1px` Ledger Hairline (`#e4e4e7`) border.
- **Do** translate every backend enum (`FREE_LEND`, `PAID_LEND`, `NEW`, `PENDING`) through shared plain-language formatters before rendering it in the UI.
- **Do** show explicit error cards with a `Retry` button whenever an API request fails, rather than silently rendering an empty catalog state.
- **Do** confirm borrow, buy, and claim requests through an accessible `ConfirmDialog` that reminds both neighbors that exchanges and payments happen offline in person.
- **Do** keep keyboard focus rings visible (`2px` Bookmark Indigo `#4f46e5` with `2px` offset) and honor `prefers-reduced-motion: reduce` across carousels and animations.

### Don't:
- **Don't** add noisy marketplace banners, multi-hue neon gradients, glowing shadows, or dark-mode SaaS hero treatments that fight the quiet daylight reading-room palette.
- **Don't** nest bordered cards inside another bordered card; use `1px solid #e4e4e7` hairline dividers inside single-surface panels instead.
- **Don't** render raw technical errors (`Firebase: Error`, `Unexpected token '<'`, `.env` notices) or browser-native `window.alert()` / `window.confirm()` popups.
- **Don't** strip native `<select>` arrows with `appearance-none` unless a crisp right-aligned `ChevronDown` icon is rendered inside the control.
- **Don't** invent phantom footer links (`Pricing`, `Careers`, `FAQ`), fake user metrics, testimonials, or language implying online checkout or automated payment processing.
- **Don't** use raw Unicode emojis for product workflow steps or UI chrome; use consistent monochrome `lucide-react` stroke icons instead.
