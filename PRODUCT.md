# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Local neighborhood readers and students who want affordable access to physical books nearby or want to circulate finished books sitting idle on home shelves instead of letting them collect dust.
- **Secondary roles:**
  - **Guests (unauthenticated visitors):** Browse featured listings and run multi-filter/location searches across approved available books before signing up.
  - **Book Owners:** List physical books with cover photos and sharing terms, review borrow/buy/claim requests, coordinate local handoffs in chat, and confirm returns.
  - **Admins:** Review pending book submissions in the Admin Panel and approve or reject them before public visibility.

## Product Purpose

LitLink turns personal bookshelves into a localized, community-shared library. Members can lend books for free, lend for a small fee, sell used books, or give books away—saving money, reducing paper and shipping waste, and encouraging consistent reading habits through personal Reading Journey goals.

Success means readers reliably discover nearby books that match their criteria, coordinate safe local exchanges directly with book owners, complete borrow-and-return workflows without dropped state, and keep physical books circulating across the community.

## Positioning

Unlike unstructured social-media book groups or generic used-book classifieds, LitLink combines structured multi-filter and Haversine km-radius discovery, mandatory admin moderation before listing publication, atomic end-to-end borrow/buy/claim/return state tracking with in-app notifications, and real-time 1-to-1 owner chat in one dedicated neighborhood lending platform.

## Operating Context

- Used in desktop and mobile web browsers (`React 18` + `Vite` SPA backed by `Netlify Functions` / Express REST API, `PostgreSQL` via `Prisma ORM`, `Firebase Authentication`, and `Firebase Firestore`).
- Users authenticate with Email/Password or Google Sign-In, save a neighborhood address geocoded through OpenStreetMap Nominatim for radius matching, upload cover photos via ImgBB, and message owners in real time.
- Physical book exchanges and any paid-lend or sale payments happen **offline in person** between owner and requester.
- Currency is Bangladeshi Taka (**BDT**, symbol **`৳`**), matching local neighborhood exchanges in Bangladesh (e.g. Dhaka).

## Capabilities and Constraints

- **Confirmed capabilities:**
  - Public browsing and featured showcase of approved available books (`Dashboard`).
  - Advanced search by title/keyword, genre, transaction type (`FREE_LEND`, `PAID_LEND`, `SELL`, `GIVE`), max price (`৳` BDT), and distance radius (`km`) via Haversine calculation (`SearchBooks`).
  - Book listing with 1–5 required compressed WebP photos (`ImgBB`), condition (`NEW`, `GOOD`, `FAIR`, `POOR`), optional ISBN, and transaction mode/price (`AddBookModal`).
  - Admin moderation queue (`AdminPanel`) where every new book starts as `is_approved = false` until approved or rejected/deleted.
  - Transactional request lifecycle (`PENDING` → `APPROVED` / `REJECTED` → `RETURNED`) synchronized with book status and in-app notifications (`NotificationsDropdown`).
  - Real-time 1-to-1 chat threads stored in Firestore (`Messages`).
  - Personal reading target tracking (`ReadingJourney`) and profile location syncing (`ProfileModal`).
- **Durable constraints:**
  - **Offline handoff & settlement only:** No built-in online payment gateway; never claim or imply online checkout, escrow, or automated billing.
  - **Mandatory admin moderation:** New listings must remain hidden from public discovery until approved by an Admin.
  - **BDT (`৳`) currency conventions:** Format all borrow fees, sale prices, and max-price filters in Bangladeshi Taka (`৳`, BDT).
  - **Honest scope (no phantom features):** Never add invented testimonials, fake metrics, pricing tiers, or unwired claims; existing placeholder UI links (`Footer` Pricing/Careers/FAQ/Newsletter and `Auth` Terms/Privacy/Forgot password) are unwired placeholders and must not be treated as real capabilities.
- **Explicitly undecided / not yet built:**
  - Owner edit/delete book management inside `ProfileModal`.
  - Automated overdue reminder scheduling (`due_date` and `RETURN_REMINDER` exist in schema, not yet triggered).
  - Borrower ratings, reviews, or security-deposit mechanisms.

## Brand Commitments

- **Name:** `LitLink` (`LitLink: Localized Community Book Sharing`).
- **Core motto & voice:** *"Books are meant to be shared, not stored. Knowledge grows when it moves."* — warm, community-minded, direct, and grounded in three pillars: **Save Money**, **Reduce Waste**, and **Grow Together**.
- **Existing brand assets:** Uses the `LitLink` wordmark paired with an open-book icon (`lucide-react` `BookOpen`) and custom SVG favicon (`public/favicon.svg`).
- **Visual craft benchmark (standing preference):** Clean, trustworthy modern library & book discovery catalog sitting alongside **Libby / OverDrive**, **Bookshop.org**, and **StoryGraph**—crisp white and cool daylight surfaces, classic serif display paired with clear humanist sans-serif UI, and library cobalt blue (`#2563eb`) primary actions without decorative SaaS gimmicks.

## Evidence on Hand

- Live relational schema (`prisma/schema.prisma`), serverless API (`netlify/functions/api.mts`), Firestore chat implementation (`src/pages/Messages.tsx`), and full React web app (`src/`).
- Project documentation and ERD in `docs/` (`docs/LitLink_Final_Project_Report.docx`, `docs/LitLink_PostgreSQL_Documentation_Simple.docx`, `docs/LitLink_Web_App_CRUD_Auth_Upload_Documentation.docx`, `docs/LitLink_ERD.png`).
- **Absences not to fabricate:** No verified user testimonials, no live community size or circulation statistics, no press logos, no paid subscription plans, no active newsletter signup backend, and no careers/company pages.

## Product Principles

1. **Structured trust over social-group noise:** Every public listing is admin-moderated and clearly states sharing mode, condition, price, and neighborhood so readers can act with confidence.
2. **Local proximity first:** Neighborhood geocoding and km-radius discovery prioritize nearby exchanges that make physical handoffs effortless and sustainable.
3. **Clear, atomic exchange lifecycles:** Availability, request status, notifications, and 1-to-1 chat stay tightly synchronized from discovery through safe return.
4. **Honest scope, zero phantom features:** Interface copy and navigation reflect only real working capabilities—no fabricated social proof, payment promises, or dead marketing hooks.
