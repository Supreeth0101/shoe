# Johnson & Co UI and UX Design Brief

Design the storefront around detailed shoe photography, a concise catalog, and quick cross-category comparison. Use warm neutrals, dark pine actions, and editorial serif headings. Keep price, size availability, and comparison controls readable beside the photography on any screen.

## Visual system

| Token | Value | Use |
| --- | --- | --- |
| Canvas | `#F6F2EB` | Site background and photo framing |
| Surface | `#FFFFFF` | Forms, controls, and comparison cells |
| Ink | `#20251F` | Headings, body, and prices |
| Muted ink | `#565D53` | Secondary text and specifications |
| Pine | `#254638` | Primary buttons, links, and selected states |
| Focus | `#7B4F24` | 2 px ring with 2 px offset |
| Border | `#D8D5CD` neutral, `#75796F` controls | Subtle dividers and stronger borders where needed to identify controls |
| Error | `#A12B27` | Error text and field indicator, paired with a message |

Use Instrument Serif for display headings and DM Sans for body and controls, with Georgia and system sans fallbacks. Self-host the fonts or bundle them through Next.js. Set the home headline to 48–76 px, interior page headings to 36–56 px, product card names to 20–24 px, body to 16 px (line height 1.5), and small labels to 14 px. Use tabular numerals for prices and timers. Keep touch targets at least 44 × 44 CSS px. Use 4, 8, 12, 16, 24, 32, 48, and 64 px spacing, 8 px corner radius for fields and buttons, and 12 px for photo frames. Use shadows only for overlays and the compare tray.

## Global structure and responsive behavior

- Use a centered 1,280 px maximum content width, with 16 px gutters below 640 px, 24 px from 640 px, and 40 px from 1,024 px. Use one catalog column below 640 px, two from 640 px, and three from 1,024 px.
- The desktop header shows the text wordmark **Johnson & Co**, the three categories, Compare with a count when selected, and Sign in or Account. At widths below 1,024 px, use the wordmark, Compare, and a Menu button that opens a keyboard-accessible dialog with the categories and account action. Escape closes it and restores focus to Menu.
- The footer includes collections, Privacy, and “Concept footwear and sample pricing.” Use a page skip link, one primary heading per page, semantic landmarks, and a consistent breadcrumb on product details.
- Use 4:3 card frames with `object-fit: contain`, warm backgrounds, and equal photo size. Give photos explicit dimensions and stable placeholders. Product descriptions and specifications stay visible as regular text.

## Screen layouts and components

| Screen | Reading and interaction order | Responsive behavior |
| --- | --- | --- |
| Home | Header, featured Alder Court image and headline “Find your next pair”, Browse all, then Casuals, Sneakers, Formal Shoes and footer. Use Alder, Meridian, and Sterling images on the category tiles. | Two-column hero from 1,024 px. At smaller widths show headline and Browse all before image. Stack category tiles on phones. |
| Listing | Heading, search, UK size, sort, count, then cards and pagination when needed. Card order is image, name, colorway, price, stock, Compare toggle. | Show filter controls in a vertical stack on small phones. Keep the search visibly labeled. Empty state uses Clear filters, or Back to results for an out-of-range page. |
| Product | Breadcrumb, overview image, thumbnails, name, price, colorway, description, size picker, Compare, then construction, fit, weight and care. | Two columns from 1,024 px, with the gallery left and product information right. Below that, stack gallery then information. Keep thumbnail row operable without drag gestures. |
| Compare tray | Selection count, shoe names with removal controls, Clear all, and View comparison. Show for one to three selected items outside the comparison, sign-in, account and privacy pages. | Fixed above the bottom safe area. On mobile, wrap controls and allow long labels to wrap. Reserve equivalent space below page content so the tray cannot cover keyboard focus or footer content. |
| Compare | Heading, summary, Copy link and Clear all, then semantic comparison table. Each column starts with a linked thumbnail, shoe name, and Remove button. | Use a labeled, keyboard-focusable horizontal scroll region on narrow screens, sticky row headings, and min width 144 px per shoe column. Keep the row header compact and clearly signal scrolling when columns extend off-screen. |
| Sign in | Centered panel up to 420 px with heading, concise SMS explanation, one input per step, primary submit, and relevant secondary actions. | Keep controls above the software keyboard when possible. Use a telephone input with numeric keyboard for mobile and one text input with numeric keyboard and one-time-code autocomplete for the OTP. |
| Account and Privacy | Account shows masked number and Sign out. Privacy explains phone verification, the SMS provider, retention, and operator contact. | Use the same header and a single readable content column. |

Compare rows appear in this order: Price, Category, Colorway, Upper, Lining, Insole, Outsole, Closure, Fit, Weight per shoe, Available UK sizes, and Care. List sizes ascending or show “Sold out”. Use row and column headers and make each product name a clickable detail link. Use `aria-pressed` on toggles, accessible removal names that include the model, and a polite live region for selection changes. Gallery thumbnail buttons announce the view and identify the current photo. For sign-in, associate errors with the relevant field, announce request status, and update the resend display without a live announcement every second.

Check AA text contrast, focus order, 200% zoom, reduced motion, full keyboard operation and reflow at 320 CSS px. All interactions need a visible focus state. Available, selected, unavailable, and error states use text or accessibility semantics in addition to color. [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Product content and original concepts

Use the names, slugs, prices and sizes from the [Product Requirements Document](01-product-requirements.md). The descriptions and specifications below are the seed copy. Weight is for one UK size 8 shoe.

### Alder Court

![Sand and oat casual lace-up with a forest green heel tab and cream rubber cupsole](concepts/alder-court.png)

**Description.** A low-top casual lace-up with soft sand suede, oat canvas, and a forest green heel tab.

**Construction.** Sand suede toe and eye stay, oat cotton canvas quarters, round cotton laces, and a cream cupsole with a fine gum edge.

- **Upper / lining / insole / outsole** — Suede and cotton canvas / Cotton twill / Cushioned foam / Gum rubber
- **Closure / fit / weight** — Lace-up / Standard fit with a rounded toe / 325 g
- **Care** — Brush suede when dry. Spot-clean canvas with a damp cloth.

### Harbor Slip-On

![Stone olive canvas slip-on with elastic gussets and a biscuit suede heel](concepts/harbor-slip-on.png)

**Description.** An olive canvas slip-on with tone-on-tone elastic and a biscuit suede heel.

**Construction.** A plain vamp, elastic side gussets, contrast heel bar tack, padded collar, and bone rubber footwall.

- **Upper / lining / insole / outsole** — Cotton canvas and suede / Cotton canvas / Cushioned foam / Vulcanized gum rubber
- **Closure / fit / weight** — Elastic slip-on / Snug instep with a rounded toe / 280 g
- **Care** — Brush loose dirt off. Spot-clean by hand and air-dry.

### Meridian Runner

![Slate blue mesh sneaker with angular overlays and a sculpted ivory midsole](concepts/meridian-runner.png)

**Description.** A slate blue sneaker with layered cushioning and a geometric lacing cage.

**Construction.** Slate mesh, tonal synthetic overlays, a silver heel pull, sculpted EVA midsole, and charcoal traction pods.

- **Upper / lining / insole / outsole** — Mesh and synthetic overlays / Breathable mesh / Removable EVA / Rubber traction pods over EVA
- **Closure / fit / weight** — Lace-up / Standard fit with a padded heel / 305 g
- **Care** — Wipe with mild soap and a damp cloth. Air-dry.

### Vector Low

![Chalk leather sneaker with a perforated toe and brick rust suede heel overlay](concepts/vector-low.png)

**Description.** A chalk leather sneaker finished with a brick rust heel and an understated perforated toe.

**Construction.** Matte leather, asymmetric suede heel overlay, flat cotton laces, and a cream rubber cupsole with shallow herringbone tread.

- **Upper / lining / insole / outsole** — Smooth leather and suede / Microfiber / Cushioned foam / Rubber
- **Closure / fit / weight** — Lace-up / Standard fit with a roomy forefoot / 365 g
- **Care** — Wipe leather with a dry cloth and use a suede brush on the heel.

### Sterling Oxford

![Espresso leather Oxford with closed lacing, a stitched cap toe, and a stacked heel](concepts/sterling-oxford.png)

**Description.** An espresso leather Oxford with a burnished cap toe and a clean, almond-shaped profile.

**Construction.** Closed five-eyelet lacing, a straight stitched cap toe, and a stacked heel with a rubber heel insert.

- **Upper / lining / insole / outsole** — Smooth leather / Leather / Leather-lined foam / Leather with rubber heel insert
- **Closure / fit / weight** — Closed lace-up / Close instep with an almond toe / 410 g
- **Care** — Wipe clean, use neutral leather cream, and dry away from direct heat.

### Regent Derby

![Ink black pebbled leather Derby with open lacing and a stitched split toe](concepts/regent-derby.png)

**Description.** A pebbled black leather Derby with a split toe and a low-profile sole.

**Construction.** Open four-eyelet lacing, a stitched split-toe apron, a subtly squared almond toe, and a stacked heel.

- **Upper / lining / insole / outsole** — Pebbled leather / Leather / Leather-lined foam / Low-profile rubber
- **Closure / fit / weight** — Open lace-up / Adjustable instep with a standard forefoot / 395 g
- **Care** — Brush dust off, apply black or neutral polish, and buff with a soft cloth.

## Image delivery and generation prompts

The six PNGs in `docs/concepts/` are original 1,254 × 1,254 px renders made with the built-in ImageGen tool. For each SKU, create three WebP assets from its source at build preparation time. Store them at `public/images/shoes/<slug>/overview.webp`, `upper-detail.webp`, and `sole-detail.webp`. Keep the full square overview. Crop the other images to show the upper or closure and the visible sole edge or heel. Use the raw source before resizing, choose crop bounds by eye for each model, and preserve a minimum 500 px width per detail without upscaling. Keep the same colorway and lighting throughout. Target ≤ 250 KB per WebP. Gallery alt text identifies the model and the actual detail shown. Seed only verified files and record their real dimensions.

Each generation prompt uses this opening: “Use case: product-mockup. Asset type: front three-quarter catalog concept image for Johnson & Co.” Insert the relevant subject below, followed by: “Photorealistic editorial studio product photography, seamless warm ivory backdrop #F6F2EB, soft diffuse upper-left key light, restrained contact shadow, crisp detail. Shoe centered with generous margins and fully in frame, heel right and toe left toward camera, square composition suitable for 4:3 crop. Exactly one shoe, no other objects, no text, no recognizable logos, no watermark.”

| Concept | Subject in the prompt |
| --- | --- |
| Alder Court | Single original casual low-top lace-up. Sand suede toe and eye stay, oat cotton canvas quarter panels, round ivory cotton laces, forest green heel tab, off-white rubber cupsole with a finely ribbed gum outsole edge. Restrained 1970s tennis-inspired shape with original plain panels. |
| Harbor Slip-On | Single original stone olive canvas casual slip-on. Plain vamp, matching olive elastic side gussets, biscuit suede heel counter with contrast bar tack, padded collar, bone vulcanized rubber footwall with fine foxing and gum tread, rounded plain toe. |
| Meridian Runner | Single original slate-blue sneaker. Airy slate blue mesh with tonal blue-gray synthetic overlay lacing cage, reflective silver heel pull, sculpted layered off-white EVA midsole and charcoal rubber traction pods. Original angular side overlay geometry with no recognizable brand markings. |
| Vector Low | Single original chalk and rust low-top sneaker. Chalk matte smooth leather upper with subtle toe perforations, brick rust asymmetric suede heel overlay, flat chalk laces, charcoal eyerow stitching, sculpted cream rubber cupsole with shallow herringbone outsole. |
| Sterling Oxford | Single original espresso smooth leather formal Oxford. Closed five-eyelet dark waxed lacing, straight stitched cap toe, sleek almond-shaped last, thin dark leather outsole with stacked heel and discreet black rubber heel insert. Refined burnishing and subtle leather pores. |
| Regent Derby | Single original black formal Derby leather shoe. Deep ink black pebbled leather, open four-eyelet lacing, elegant split-toe apron seam with black stitching, subtly squared almond toe, slender stacked heel and dark low-profile rubber sole. |
