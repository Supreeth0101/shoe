# Johnson & Co Product Requirements Document

Johnson & Co is a footwear catalog where shoppers can find shoes by category, see prices and size availability, examine construction details, and compare models side by side. Visitors can browse and compare immediately. They can also sign in using an Indian mobile number and a one-time SMS code.

## Launch assumptions

- **Market and language.** The initial audience is in India. Use English, Indian rupees (INR), and integer UK sizes 6–11. The mobile number field uses a fixed +91 prefix.
- **Business scope.** The first release covers catalog discovery, comparison, and a minimal account page. Checkout, cart, payments, shipping, reviews, wishlists, and an admin interface are deferred.
- **Inventory and pricing.** Prices and stock are demo values. Each shoe model has one colorway and one price across sizes. Seed fixtures provide inventory and product content. Operators use versioned imports or migrations to change them.
- **Identity.** The first successful code verification creates an account. A returning number opens the existing account. The account page shows a masked number and a sign-out action.
- **Comparison ownership.** Compare two or three distinct models, including models across categories. The selection stays in the current browser and can be shared as a URL.
- **Product photography.** Six original concept images establish the collection. Materials and fit are fictional design specifications. The prototype identifies concept imagery and sample pricing in its site footer.

## Users and goals

| User | Goal | Success condition |
| --- | --- | --- |
| Category shopper | Find a shoe for daily wear, sport-inspired style, or formal use | Opens a category, narrows by size or search, and reaches a relevant product |
| Detail-oriented shopper | Judge design, fit, and cost | Sees clear photography, materials, fit guidance, available sizes, and the INR price |
| Comparison shopper | Decide among shortlisted shoes | Aligns two or three models and reads consistent price, construction, fit, and stock rows |
| Returning shopper | Access an account with minimal typing | Enters a mobile number and SMS code and lands at the intended page |

## Functional requirements

| ID | Requirement | Release acceptance |
| --- | --- | --- |
| P01 | Home and navigation | Home shows a featured shoe, links to Casuals, Sneakers, and Formal Shoes, and a Browse all action. Global navigation includes Compare and Sign in or Account. Categories have independent URLs and work on mobile and desktop. |
| P02 | Catalog browsing | Lists show the shoe image, name, colorway, price, availability label, and Compare toggle. Search matches name, colorway, or upper material. Sort by Featured or price and filter by one in-stock UK size. The URL preserves filters and sort. Empty results offer Clear filters. |
| P03 | Product details | Detail shows its name, price, colorway, image gallery, description, construction notes, size availability, fit, weight, and care instructions. Choosing an available size updates its selection state only. A fully sold-out but published model can still be viewed and compared. |
| P04 | Selection and sharing | A card or detail toggle adds or removes a model. The tray shows the current count and allows removal. A fourth model is blocked with a message explaining how to free a slot. The compare URL reproduces its ordered selection in a fresh browser. A selection survives refresh and sign-in. |
| P05 | Comparison | Display two or three shoes side by side across all viewport sizes with the specs aligned by row. With fewer than two, guide the visitor back to the catalog. A model taken offline is removed with a clear message. The shopper can remove shoes, clear all, and copy a share link when the comparison is ready. |
| P06 | Phone and OTP sign-in | Ask for a mobile number, then a six-digit SMS code. Support paste, mobile autofill, resend, and changing the number. Handle wrong or expired codes, send failures, and resend limits. Authentication never interrupts anonymous catalog use. |
| P07 | Account and session | Successful verification creates or reuses exactly one user for the normalized number. Refresh keeps an active session. Signed-out Account visits lead to Sign in. Sign-out ends the current session and returns home. |
| P08 | Accessible responsive experience | Core flows work with keyboard, visible focus, and screen-reader labels. The site fits 320 CSS px without page-level horizontal scroll. On phones, the comparison table scrolls within its own labeled region. |

## Launch catalog

The order in this table is the Featured order. All six models are published. Each price is a sample retail display price for the model.

| Category | Model | URL slug | Colorway | Price | In-stock UK sizes |
| --- | --- | --- | --- | ---: | --- |
| Casuals | Alder Court | `alder-court` | Sand / Forest | ₹2,499 | 6, 7, 8, 9, 10 |
| Sneakers | Meridian Runner | `meridian-runner` | Slate Blue | ₹4,499 | 7, 8, 9, 10, 11 |
| Formal Shoes | Sterling Oxford | `sterling-oxford` | Espresso | ₹5,499 | 6, 7, 8, 9 |
| Casuals | Harbor Slip-On | `harbor-slip-on` | Stone Olive | ₹2,299 | 6, 7, 8, 10 |
| Sneakers | Vector Low | `vector-low` | Chalk / Rust | ₹3,799 | 7, 8, 9, 10 |
| Formal Shoes | Regent Derby | `regent-derby` | Ink Black | ₹4,899 | 7, 8, 9, 10, 11 |

## Release evidence

Demonstrate all three category routes and the six seeded price and size combinations. From an anonymous mobile session, find a shoe, inspect its construction, compare it with a different category, and open the copied URL in a fresh browser. Complete real staging sign-in with a team-controlled Indian number, reload the account, and sign out. Repeat the main paths with keyboard navigation and an accessible name check for actionable controls.

See the [App Flow Document](03-app-flow.md) for state transitions, the [UI/UX Design Brief](04-ui-ux-design-brief.md) for product content and artwork, and the [Implementation Plan](06-implementation-plan.md) for release gates.
