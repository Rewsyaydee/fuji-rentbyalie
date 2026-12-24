import { ArrowUpRight } from "lucide-react";
import { FAQS, SITE } from "@/data/site";
import Accordion from "./Accordion";

export default function FaqSection() {
  const items = FAQS.map((faq, index) => ({
    id: `faq-${index + 1}`,
    title: faq.q,
    body: faq.a,
  }));

  const waHref = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(
    "Hi Fuji.rentbyAlie! I have a question about renting the X-M5 kit.",
  )}`;

  return (
    <section
      id="faq"
      className="relative scroll-mt-24 bg-cream py-24 md:py-32"
      aria-label="Frequently asked questions"
    >
      <div className="shell">
        <div className="flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-ink/55">09 — FAQ</p>
            <h2 className="mt-4 max-w-xl font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]">
              Good to know.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-ink/70">
            Everything people ask before their first pickup — deposit, SD card,
            filters and delivery.
          </p>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <Accordion items={items} defaultOpen="faq-1" />

          <aside className="h-fit rounded-[28px] border border-ink/15 bg-cream-deep/70 p-6 md:p-8">
            <p className="eyebrow text-ink/55">Still unsure?</p>
            <p className="mt-3 font-display text-[2rem] leading-[1.05]">
              Ask Aliya directly.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              Send a WhatsApp with your dates and she&apos;ll confirm
              availability, the pickup address and the DuitNow QR for the
              deposit.
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-mono text-[11px] uppercase tracking-[0.14em] text-cream transition-colors hover:bg-ink-soft"
            >
              WhatsApp {SITE.whatsappDisplay}
              <ArrowUpRight size={15} />
            </a>
            <p className="mt-5 text-xs leading-relaxed text-ink/55">
              {SITE.pdpa}
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
