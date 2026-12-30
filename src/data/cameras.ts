import { DEPOSIT_RM, RATE_TIERS, type RateCard } from "./site";

/** Which procedural studio rig represents this camera. */
export type CameraRigKey = "xm5" | "xt30" | "dslr";

export interface KitRow {
  id: string;
  index: string;
  title: string;
  description: string;
  items: string[];
  image: string;
  /** Hotspot position on the flat-lay, in percent. */
  hotspot: { x: number; y: number };
}

export interface Camera {
  id: string;
  rigKey: CameraRigKey;
  name: string;
  shortName: string;
  /**
   * Rentable kits can be added to the bag and share the live calendar.
   * Preview-only rigs (AURA-X1) never enter the bag, calendar or pricing.
   */
  rentable: boolean;
  /** How many identical units exist. The UI shows this badge. */
  units: number;
  /** Lowest daily rate, or 0 for preview-only models. */
  fromPrice: number;
  blurb: string;
  image: string;
  kitRows: KitRow[];
  quotes: string[];
  rule: string;
  /** Per-camera rate card so the two kits can diverge in future. */
  rateCard: RateCard | null;
}

function standardRateCard(): RateCard {
  return { tiers: [...RATE_TIERS], deposit: DEPOSIT_RM };
}

export const CAMERAS: Camera[] = [
  {
    id: "xm5",
    rigKey: "xm5",
    name: "Fujifilm X-M5 Kit",
    shortName: "X-M5",
    rentable: true,
    units: 1,
    fromPrice: 55,
    blurb:
      "One small, fast Fujifilm body with the 15–45mm zoom — built for straight-out-of-camera colour.",
    image: "/images/kit/kit-flatlay.webp",
    kitRows: [
      {
        id: "camera-lens",
        index: "01",
        title: "Camera + Lens",
        description: "Fujifilm X-M5 body with the 15–45mm kit lens.",
        items: ["Fujifilm X-M5 + 15–45mm kit lens"],
        image: "/images/kit/camera-body.webp",
        hotspot: { x: 29, y: 39 },
      },
      {
        id: "flash",
        index: "02",
        title: "Flash",
        description: "External flash for the X-M5 only — fill light after sunset.",
        items: ["External flash (X-M5 only)"],
        image: "/images/kit/flash.webp",
        hotspot: { x: 64, y: 36 },
      },
      {
        id: "power",
        index: "03",
        title: "Power",
        description:
          "Two Beston batteries and the dual charger, so you're never on one bar.",
        items: ["2× Beston batteries", "Dual battery charger"],
        image: "/images/kit/batteries.webp",
        hotspot: { x: 30, y: 64 },
      },
      {
        id: "storage",
        index: "04",
        title: "Storage",
        description:
          "SanDisk Ultra SD card — 128GB or 32GB depending on the unit.",
        items: ["128GB / 32GB SanDisk Ultra SD card"],
        image: "/images/kit/sd-card.webp",
        hotspot: { x: 76, y: 66 },
      },
      {
        id: "carry",
        index: "05",
        title: "Carry",
        description: "Camera bag and strap to keep the whole kit together.",
        items: ["Camera bag + strap"],
        image: "/images/kit/bag-strap.webp",
        hotspot: { x: 59, y: 63 },
      },
    ],
    quotes: [
      "Fujifilm X-M5 + 15–45mm kit lens",
      "External flash (X-M5 only)",
      "2× Beston batteries",
      "128GB / 32GB SanDisk Ultra SD card",
      "Dual battery charger",
      "Camera bag + strap",
    ],
    rule: "Adding/changing lens filters is allowed; no camera modifications.",
    rateCard: standardRateCard(),
  },
  {
    id: "xt30",
    rigKey: "xt30",
    name: "Fujifilm X-T30 II Kit",
    shortName: "X-T30 II",
    rentable: true,
    units: 1,
    fromPrice: 55,
    blurb:
      "26MP X-Trans CMOS 4 sensor, tactile dials and the XF 35mm f/1.4 R — a classic Fujifilm pairing for portraits and low light.",
    image: "/images/kit/camera-body.webp",
    kitRows: [
      {
        id: "camera-lens",
        index: "01",
        title: "Camera + Lens",
        description: "Fujifilm X-T30 II body with the XF 35mm f/1.4 R lens.",
        items: ["Fujifilm X-T30 II body + XF 35mm f/1.4 R lens"],
        image: "/images/kit/camera-body.webp",
        hotspot: { x: 50, y: 45 },
      },
      {
        id: "accessories",
        index: "02",
        title: "Accessories",
        description:
          "The rest of the kit (batteries, card, bag) is confirmed on WhatsApp when you book.",
        items: ["Remaining accessories confirmed on WhatsApp"],
        image: "/images/kit/kit-flatlay.webp",
        hotspot: { x: 50, y: 60 },
      },
    ],
    quotes: [
      "Fujifilm X-T30 II body + XF 35mm f/1.4 R lens",
      "Remaining accessories confirmed on WhatsApp",
    ],
    rule: "Adding/changing lens filters is allowed; no camera modifications.",
    rateCard: standardRateCard(),
  },
  {
    id: "aura-x1",
    rigKey: "dslr",
    name: "AURA-X1 DSLR",
    shortName: "AURA-X1",
    rentable: false,
    units: 0,
    fromPrice: 0,
    blurb:
      "A studio-only concept rig with a 9-blade iris, flip mirror box and scissor flash — built to show the lighting tech. It isn't part of the rental fleet.",
    image: "",
    kitRows: [],
    quotes: [],
    rule: "",
    rateCard: null,
  },
];

/** Kits that can be booked, priced and added to the bag. */
export const RENTABLE_CAMERAS = CAMERAS.filter((camera) => camera.rentable);
export const PREVIEW_CAMERAS = CAMERAS.filter((camera) => !camera.rentable);
export const PRIMARY_CAMERA = CAMERAS[0];

export function getCamera(id: string): Camera | undefined {
  return CAMERAS.find((camera) => camera.id === id);
}

export function getRentableCamera(id: string): Camera | undefined {
  return RENTABLE_CAMERAS.find((camera) => camera.id === id);
}

/** Rate card for a camera id; unknown/preview ids fall back to the first kit. */
export function rateCardFor(cameraId: string): RateCard {
  const camera = getRentableCamera(cameraId) ?? PRIMARY_CAMERA;
  return camera.rateCard as RateCard;
}
