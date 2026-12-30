export type HeroMode = "auto" | "3d" | "static";

export const SITE = {
  name: "Fuji.rentbyAlie",
  owner: "Nur Aliya Batrisya Binti Mohd Nasrul",
  whatsapp: "60123709024",
  whatsappDisplay: "+60123709024",
  instagram: "fuji.rentbyalie",
  instagramUrl: "https://www.instagram.com/fuji.rentbyalie/",
  area: "Bandar Bukit Puchong 2",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Bandar%20Bukit%20Puchong%202",
  disclaimer: "Not affiliated with FUJIFILM Corporation.",
  url: "https://fuji-rentbyalie.vercel.app",
  /** "auto" lets the hero choose 3D or the static fallback on the device. */
  heroMode: "auto" as HeroMode,
  pdpa:
    "Photos and personal details you send us on WhatsApp are used only to process your rental and are deleted after the camera is returned. IC / passport copies are used solely for rental security.",
} as const;

export const NAV_LINKS = [
  { label: "Fleet", href: "#fleet" },
  { label: "Raw Shots", href: "#raw-shots" },
  { label: "Rates", href: "#rates" },
  { label: "Availability", href: "#availability" },
  { label: "T&Cs", href: "#terms" },
  { label: "FAQ", href: "#faq" },
] as const;

export const HERO = {
  image: "/images/gallery/sunset/sunset-01.webp",
  swapImage: "/images/gallery/sunset/sunset-02.webp",
  eyebrow: "Fujifilm X-M5 & X-T30 II Kits · Selangor & KL",
  line1: "Shoot straight out of camera.",
  line2: "Rent Fuji in Puchong.",
  pill: "From RM55/day • RM50 Deposit",
  ctaPrimary: "Check Dates & Book",
  ctaSecondary: "Explore Raw Shots",
} as const;

export const HERO_CALLOUTS = [
  { id: "lens", text: "15–45MM KIT LENS", side: "left" },
  { id: "flash", text: "EXTERNAL FLASH (X-M5)", side: "right" },
  { id: "batteries", text: "2× BESTON BATTERIES", side: "left" },
  { id: "storage", text: "128GB SANDISK ULTRA", side: "right" },
] as const;

export const DEPOSIT_RM = 50;

export interface RateTier {
  id: string;
  index: string;
  label: string;
  minDays: number;
  maxDays: number | null;
  ratePerDay: number;
}

export const RATE_TIERS = [
  { id: "tier-1", index: "01", label: "1–2 days", minDays: 1, maxDays: 2, ratePerDay: 65 },
  { id: "tier-2", index: "02", label: "3–5 days", minDays: 3, maxDays: 5, ratePerDay: 60 },
  { id: "tier-3", index: "03", label: "6+ days", minDays: 6, maxDays: null, ratePerDay: 55 },
] as const satisfies readonly RateTier[];

/** Per-camera pricing card. Both rentable kits currently share this one. */
export interface RateCard {
  tiers: readonly RateTier[];
  deposit: number;
}

export const STANDARD_RATE_CARD: RateCard = {
  tiers: RATE_TIERS,
  deposit: DEPOSIT_RM,
};

export const TERMS = [
  {
    id: 1,
    title: "Rental Period",
    body: "Pickup 8:00 PM onwards, a day before the rental date. Return before 10:00 PM on the last rental date. Late returns (without notice) incur additional charges of RM65/day. Extra days may be added subject to availability.",
  },
  {
    id: 2,
    title: "Rental Fees and Payment",
    body: "Full rental payment is required upon collection of the camera. A refundable deposit of RM50 is required for each rental (paid to lock booking dates).",
  },
  {
    id: 3,
    title: "Client Responsibilities",
    body: "Client is responsible for the camera's condition during the rental period; care & lawful use only; any damage, theft, or loss is the client's full responsibility.",
  },
  {
    id: 4,
    title: "Prohibited Uses",
    body: "May not be sub-rented, loaned, or used for illegal activities. No modifications to the camera (adding/changing filters is allowed).",
  },
  {
    id: 5,
    title: "Inspection and Maintenance",
    body: "Inspected by both parties upon collection and return. Client must notify the owner immediately of any malfunctions or damages.",
  },
  {
    id: 6,
    title: "Insurance and Liability",
    body: "Client bears cost of repair or replacement if damaged or lost (up to RM3,000 for total damage). Owner is not responsible for injuries or damages caused by use.",
  },
  {
    id: 7,
    title: "Fraud Prevention",
    body: "A copy of client's identification (e.g., IC/passport) must be provided at rental; owner may verify identity and rental purpose.",
  },
  {
    id: 8,
    title: "Cancellation Policy",
    body: "Cancellations must be made at least 3 days in advance to avoid penalties. Deposits are non-refundable for last-minute cancellations.",
  },
] as const;

export const BOOKING_STEPS = [
  {
    n: "01",
    title: "Pick dates & bag",
    body: "Choose your dates, check live availability and add the X-M5 or X-T30 II kit to your booking bag.",
  },
  {
    n: "02",
    title: "Confirm & lock",
    body: "Aliya confirms the dates on WhatsApp. The RM50 deposit via DuitNow QR + your IC copy locks the booking.",
  },
  {
    n: "03",
    title: "Collect",
    body: "8:00 PM onwards, the night before your rental. Pay the balance at pickup and inspect the kit together.",
  },
  {
    n: "04",
    title: "Return",
    body: "Before 10:00 PM on your last rental day. Inspect together and get the RM50 deposit back.",
  },
] as const;

export const LOGISTICS = [
  {
    id: "pickup",
    label: "Self-Pickup",
    detail: "Bandar Bukit Puchong 2",
    message: "Self-Pickup (Bandar Bukit Puchong 2)",
  },
  {
    id: "lalamove",
    label: "Lalamove",
    detail: "Delivery paid by customer",
    message: "Lalamove (paid by customer)",
  },
] as const;

export type LogisticsId = (typeof LOGISTICS)[number]["id"];

export const FAQS = [
  {
    q: "Which cameras can I rent?",
    a: "Two kits: the Fujifilm X-M5 (body with the 15–45mm kit lens) and the Fujifilm X-T30 II (body with the XF 35mm f/1.4 R lens; remaining accessories confirmed on WhatsApp). Both share the same rate card and one live calendar. The AURA-X1 shown as a model in the 3D studio is a preview-only concept — it is not for rent.",
  },
  {
    q: "When do I get the RM50 deposit back?",
    a: "The RM50 is refunded right after the kit is inspected on return, as long as everything is undamaged and complete. It is kept separate from the rental fee.",
  },
  {
    q: "Can I transfer the photos off the SD card?",
    a: "Yes. The SanDisk Ultra card is part of the kit, so bring a laptop or card reader and copy your shots before returning it — the card goes back with the camera.",
  },
  {
    q: "Can I add or change lens filters?",
    a: "Adding or changing lens filters is allowed. Any other modification to the camera is not.",
  },
  {
    q: "Can I extend my rental?",
    a: "Extra days may be added subject to availability — message Aliya on WhatsApp before your last rental day and we'll confirm.",
  },
  {
    q: "How much is Lalamove delivery?",
    a: "Lalamove is arranged and paid for by the customer. Self-pickup in Bandar Bukit Puchong 2 is free.",
  },
  {
    q: "What happens to my IC copy?",
    a: "Your IC or passport copy is used solely for rental security and identity verification, and is deleted after the camera is returned.",
  },
] as const;

export type GalleryCategory = "winter" | "sunset" | "greens";

export interface GalleryImage {
  id: string;
  src: string;
  category: GalleryCategory;
  caption: string;
  alt: string;
  portrait?: boolean;
}

/** All 15 real X-M5 shots, interleaved so the "All" strip reads as a contact sheet. */
export const GALLERY: GalleryImage[] = [
  {
    id: "sunset-01",
    src: "/images/gallery/sunset/sunset-01.webp",
    category: "sunset",
    caption: "Horizon, last light",
    alt: "Sun sitting on the horizon behind bare trees in warm golden light",
  },
  {
    id: "winter-01",
    src: "/images/gallery/winter/winter-01.webp",
    category: "winter",
    caption: "Valley, first snow",
    alt: "Snow-covered mountain valley under a pale winter sky",
  },
  {
    id: "greens-01",
    src: "/images/gallery/greens/greens-01.webp",
    category: "greens",
    caption: "Green wall, travellers",
    alt: "Travellers looking out at green mountains veiled in mist",
  },
  {
    id: "sunset-02",
    src: "/images/gallery/sunset/sunset-02.webp",
    category: "sunset",
    caption: "Magenta over the lake",
    alt: "Magenta and violet sunset clouds over dark hills and a lake",
  },
  {
    id: "greens-02",
    src: "/images/gallery/greens/greens-02.webp",
    category: "greens",
    caption: "Tussock & snow patches",
    alt: "Alpine valley with tussock grass, snow patches and blue sky",
  },
  {
    id: "winter-02",
    src: "/images/gallery/winter/winter-02.webp",
    category: "winter",
    caption: "Peak above the ridge",
    alt: "Snowy mountain peak rising above a dark ridgeline",
  },
  {
    id: "greens-04",
    src: "/images/gallery/greens/greens-04.webp",
    category: "greens",
    caption: "Waterfall into the lake",
    alt: "A waterfall dropping down a green cliff into a turquoise lake",
    portrait: true,
  },
  {
    id: "sunset-03",
    src: "/images/gallery/sunset/sunset-03.webp",
    category: "sunset",
    caption: "First light, bare trees",
    alt: "Warm dawn light behind silhouetted bare trees and evergreens",
  },
  {
    id: "winter-03",
    src: "/images/gallery/winter/winter-03.webp",
    category: "winter",
    caption: "Two hikers, snowline",
    alt: "Two hikers walking toward a snow-covered mountain",
    portrait: true,
  },
  {
    id: "greens-05",
    src: "/images/gallery/greens/greens-05.webp",
    category: "greens",
    caption: "Sound from the water",
    alt: "Steep green cliffs meeting calm water under a soft sky",
    portrait: true,
  },
  {
    id: "sunset-04",
    src: "/images/gallery/sunset/sunset-04.webp",
    category: "sunset",
    caption: "Field, golden hour",
    alt: "Low sun over a wide field edged by dark trees",
  },
  {
    id: "greens-06",
    src: "/images/gallery/greens/greens-06.webp",
    category: "greens",
    caption: "Forest stream",
    alt: "A rushing turquoise stream cutting through a dark forest",
    portrait: true,
  },
  {
    id: "winter-04",
    src: "/images/gallery/winter/winter-04.webp",
    category: "winter",
    caption: "Snow-dusted hills",
    alt: "Snow-dusted hills and a bright peak beyond them",
  },
  {
    id: "greens-03",
    src: "/images/gallery/greens/greens-03.webp",
    category: "greens",
    caption: "Long valley, clear sky",
    alt: "A wide mountain valley with snow patches and a deep blue sky",
  },
  {
    id: "greens-07",
    src: "/images/gallery/greens/greens-07.webp",
    category: "greens",
    caption: "Cromwell Bakery, green front",
    alt: "The green timber storefront of the historic Cromwell Bakery",
  },
];

export const GALLERY_FILTERS = [
  { id: "all", label: "All" },
  { id: "winter", label: "Winter" },
  { id: "sunset", label: "Sunset" },
  { id: "greens", label: "Greens" },
] as const;

export type GalleryFilterId = (typeof GALLERY_FILTERS)[number]["id"];

export const SOOC_PAIRS = [
  {
    id: "winter",
    label: "Winter",
    src: "/images/gallery/winter/winter-01.webp",
    alt: "Snow-covered mountain valley in winter",
  },
  {
    id: "sunset",
    label: "Sunset",
    src: "/images/gallery/sunset/sunset-01.webp",
    alt: "Sunset horizon behind bare trees",
  },
  {
    id: "greens",
    label: "Greens",
    src: "/images/gallery/greens/greens-01.webp",
    alt: "Green mountains behind a group of travellers",
  },
] as const;

/** Manifesto run: strings are revealed word by word, chips are inline photo capsules. */
export type ManifestoToken =
  | { type: "text"; text: string }
  | { type: "chip"; src: string; alt: string };

export const MANIFESTO: ManifestoToken[] = [
  {
    type: "text",
    text: "Fuji.rentbyAlie is a Puchong rental desk for people who shoot straight out of camera",
  },
  { type: "chip", src: "/images/gallery/winter/winter-01.webp", alt: "Snowy valley" },
  { type: "text", text: ". Two Fujifilm kits — the X-M5 and X-T30 II — honest daily rates" },
  { type: "chip", src: "/images/gallery/sunset/sunset-01.webp", alt: "Sunset horizon" },
  { type: "text", text: ", a RM50 deposit that comes back to you" },
  { type: "chip", src: "/images/gallery/greens/greens-01.webp", alt: "Green valley" },
  {
    type: "text",
    text: ", and colour that's already finished when the shutter clicks — for students, travellers and creators across Selangor and KL.",
  },
];

export const TICKER_ITEMS = [
  "SOOC",
  "RM55/DAY FROM",
  "RM50 DEPOSIT",
  "BANDAR BUKIT PUCHONG 2",
  "FUJIFILM X-M5 + X-T30 II",
  "STRAIGHT OUT OF CAMERA",
] as const;
