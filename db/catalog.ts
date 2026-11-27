export const categories = [
  { slug: "casuals", name: "Casuals", image: "alder-court" },
  { slug: "sneakers", name: "Sneakers", image: "meridian-runner" },
  { slug: "formal", name: "Formal Shoes", image: "sterling-oxford" },
] as const;

export const shoes = [
  {
    slug: "alder-court", name: "Alder Court", categorySlug: "casuals", colorway: "Sand / Forest", price: 2499, sizes: [6,7,8,9,10],
    description: "A low-top casual lace-up with soft sand suede, oat canvas, and a forest green heel tab.",
    constructionNotes: "Sand suede toe and eye stay, oat cotton canvas quarters, round cotton laces, and a cream cupsole with a fine gum edge.",
    upperMaterial: "Suede and cotton canvas", liningMaterial: "Cotton twill", insoleMaterial: "Cushioned foam", outsoleMaterial: "Gum rubber",
    closure: "Lace-up", fit: "Standard fit with a rounded toe", weightGrams: 325, care: "Brush suede when dry. Spot-clean canvas with a damp cloth.",
    alt: "Sand and oat casual lace-up with a forest green heel tab and cream rubber cupsole",
  },
  {
    slug: "meridian-runner", name: "Meridian Runner", categorySlug: "sneakers", colorway: "Slate Blue", price: 4499, sizes: [7,8,9,10,11],
    description: "A slate blue sneaker with layered cushioning and a geometric lacing cage.",
    constructionNotes: "Slate mesh, tonal synthetic overlays, a silver heel pull, sculpted EVA midsole, and charcoal traction pods.",
    upperMaterial: "Mesh and synthetic overlays", liningMaterial: "Breathable mesh", insoleMaterial: "Removable EVA", outsoleMaterial: "Rubber traction pods over EVA",
    closure: "Lace-up", fit: "Standard fit with a padded heel", weightGrams: 305, care: "Wipe with mild soap and a damp cloth. Air-dry.",
    alt: "Slate blue mesh sneaker with angular overlays and a sculpted ivory midsole",
  },
  {
    slug: "sterling-oxford", name: "Sterling Oxford", categorySlug: "formal", colorway: "Espresso", price: 5499, sizes: [6,7,8,9],
    description: "An espresso leather Oxford with a burnished cap toe and a clean, almond-shaped profile.",
    constructionNotes: "Closed five-eyelet lacing, a straight stitched cap toe, and a stacked heel with a rubber heel insert.",
    upperMaterial: "Smooth leather", liningMaterial: "Leather", insoleMaterial: "Leather-lined foam", outsoleMaterial: "Leather with rubber heel insert",
    closure: "Closed lace-up", fit: "Close instep with an almond toe", weightGrams: 410, care: "Wipe clean, use neutral leather cream, and dry away from direct heat.",
    alt: "Espresso leather Oxford with closed lacing, a stitched cap toe, and a stacked heel",
  },
  {
    slug: "harbor-slip-on", name: "Harbor Slip-On", categorySlug: "casuals", colorway: "Stone Olive", price: 2299, sizes: [6,7,8,10],
    description: "An olive canvas slip-on with tone-on-tone elastic and a biscuit suede heel.",
    constructionNotes: "A plain vamp, elastic side gussets, contrast heel bar tack, padded collar, and bone rubber footwall.",
    upperMaterial: "Cotton canvas and suede", liningMaterial: "Cotton canvas", insoleMaterial: "Cushioned foam", outsoleMaterial: "Vulcanized gum rubber",
    closure: "Elastic slip-on", fit: "Snug instep with a rounded toe", weightGrams: 280, care: "Brush loose dirt off. Spot-clean by hand and air-dry.",
    alt: "Stone olive canvas slip-on with elastic gussets and a biscuit suede heel",
  },
  {
    slug: "vector-low", name: "Vector Low", categorySlug: "sneakers", colorway: "Chalk / Rust", price: 3799, sizes: [7,8,9,10],
    description: "A chalk leather sneaker finished with a brick rust heel and an understated perforated toe.",
    constructionNotes: "Matte leather, asymmetric suede heel overlay, flat cotton laces, and a cream rubber cupsole with shallow herringbone tread.",
    upperMaterial: "Smooth leather and suede", liningMaterial: "Microfiber", insoleMaterial: "Cushioned foam", outsoleMaterial: "Rubber",
    closure: "Lace-up", fit: "Standard fit with a roomy forefoot", weightGrams: 365, care: "Wipe leather with a dry cloth and use a suede brush on the heel.",
    alt: "Chalk leather sneaker with a perforated toe and brick rust suede heel overlay",
  },
  {
    slug: "regent-derby", name: "Regent Derby", categorySlug: "formal", colorway: "Ink Black", price: 4899, sizes: [7,8,9,10,11],
    description: "A pebbled black leather Derby with a split toe and a low-profile sole.",
    constructionNotes: "Open four-eyelet lacing, a stitched split-toe apron, a subtly squared almond toe, and a stacked heel.",
    upperMaterial: "Pebbled leather", liningMaterial: "Leather", insoleMaterial: "Leather-lined foam", outsoleMaterial: "Low-profile rubber",
    closure: "Open lace-up", fit: "Adjustable instep with a standard forefoot", weightGrams: 395, care: "Brush dust off, apply black or neutral polish, and buff with a soft cloth.",
    alt: "Ink black pebbled leather Derby with open lacing and a stitched split toe",
  },
];

export const imageViews = [
  { name: "overview", label: "Overview", width: 1100, height: 1100 },
  { name: "upper-detail", label: "Upper detail", width: 810, height: 530 },
  { name: "sole-detail", label: "Sole detail", width: 890, height: 420 },
] as const;
