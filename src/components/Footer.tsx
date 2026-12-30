import { ArrowUpRight } from "lucide-react";
import { NAV_LINKS, SITE, TICKER_ITEMS } from "@/data/site";
import AnchorLink from "./AnchorLink";

function TickerRow() {
  return (
    <div className="flex shrink-0 items-center">
      {TICKER_ITEMS.map((item) => (
        <span
          key={item}
          className="mx-6 flex shrink-0 items-center gap-6 whitespace-nowrap font-display text-[clamp(1.5rem,3vw,2.4rem)] leading-none"
        >
          {item}
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-mustard" />
        </span>
      ))}
    </div>
  );
}

export default function Footer() {
  const hello = encodeURIComponent(
    "Hi Fuji.rentbyAlie! I'd like to ask about renting the X-M5 or X-T30 II kit.",
  );
  const waHref = `https://wa.me/${SITE.whatsapp}?text=${hello}`;

  return (
    <footer id="contact" className="relative border-t border-ink/10">
      <div className="overflow-hidden border-b border-ink/10 bg-ink py-5 text-cream">
        <div className="marquee-track" aria-hidden>
          <TickerRow />
          <TickerRow />
        </div>
      </div>

      <div className="shell grid gap-12 py-16 md:grid-cols-[1.4fr_0.7fr_0.9fr] md:py-24">
        <div>
          <p className="eyebrow text-ink/55">The rental desk</p>
          <p className="mt-4 font-display text-[clamp(2.6rem,5vw,4.25rem)] leading-[0.95]">
            Fuji<span className="italic">.</span>rentbyAlie
          </p>
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-ink/75">
            Two Fujifilm kits — the X-M5 and X-T30 II — run by Aliya in Bandar
            Bukit Puchong 2. Straight-out-of-camera colour for Selangor and KL.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 font-mono text-[11px] uppercase tracking-[0.12em] text-cream transition-colors hover:bg-ink-soft"
            >
              WhatsApp {SITE.whatsappDisplay}
              <ArrowUpRight size={14} />
            </a>
            <a
              href={SITE.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center rounded-full border border-ink/25 px-5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink transition-colors hover:bg-mustard"
            >
              @{SITE.instagram}
            </a>
          </div>
        </div>

        <div>
          <p className="eyebrow text-ink/55">Explore</p>
          <ul className="mt-4 space-y-2.5">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <AnchorLink
                  href={link.href}
                  className="text-[15px] text-ink/80 underline-offset-4 transition-colors hover:text-ink hover:underline"
                >
                  {link.label}
                </AnchorLink>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow text-ink/55">Pickup</p>
          <p className="mt-4 text-[15px] leading-relaxed">{SITE.area}</p>
          <p className="text-[15px] leading-relaxed text-ink/70">Selangor, Malaysia</p>
          <p className="mt-3 text-sm leading-relaxed text-ink/65">
            Pickup 8:00 PM onwards, a day before your rental. Return before
            10:00 PM on the last rental day.
          </p>
          <a
            href={SITE.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] underline underline-offset-4"
          >
            Open in Maps <ArrowUpRight size={13} />
          </a>
        </div>
      </div>

      <div className="border-t border-ink/10">
        <div className="shell flex flex-col gap-2 py-6 pb-24 text-[12px] text-ink/60 md:flex-row md:items-center md:justify-between md:pb-6">
          <p>© 2027 Fuji.rentbyAlie. Operated by {SITE.owner}.</p>
          <p>{SITE.disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}
