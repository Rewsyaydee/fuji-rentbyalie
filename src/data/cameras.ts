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
  name: string;
  shortName: string;
  /** How many identical units exist. The UI shows this badge. */
  units: number;
  fromPrice: number;
  blurb: string;
  image: string;
  kitRows: KitRow[];
  quotes: string[];
  rule: string;
}

export const CAMERAS: Camera[] = [
  {
    id: "xm5",
    name: "Fujifilm X-M5 Kit",
    shortName: "X-M5",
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
        items: ["Fujifilm camera + 15–45mm kit lens"],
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
        description: "Two Beston batteries and the dual charger, so you're never on one bar.",
        items: ["2× Beston batteries", "Dual battery charger"],
        image: "/images/kit/batteries.webp",
        hotspot: { x: 30, y: 64 },
      },
      {
        id: "storage",
        index: "04",
        title: "Storage",
        description: "SanDisk Ultra SD card — 128GB or 32GB depending on the unit.",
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
      "Fujifilm camera + 15–45mm kit lens",
      "External flash (X-M5 only)",
      "2× Beston batteries",
      "128GB / 32GB SanDisk Ultra SD card",
      "Dual battery charger",
      "Camera bag + strap",
    ],
    rule: "Adding/changing lens filters is allowed; no camera modifications.",
  },
];

export const PRIMARY_CAMERA = CAMERAS[0];
