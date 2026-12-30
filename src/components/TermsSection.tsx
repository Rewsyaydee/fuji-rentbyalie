import { TERMS } from "@/data/site";
import Accordion from "./Accordion";
import Reveal from "./Reveal";

export default function TermsSection() {
  const items = TERMS.map((term) => ({
    id: `term-${term.id}`,
    title: `${term.id}. ${term.title}`,
    body: term.body,
  }));

  return (
    <section
      id="terms"
      className="relative scroll-mt-24 border-y border-ink/10 bg-cream-deep/60 py-24 md:py-32"
      aria-label="Terms and conditions"
    >
      <div className="shell">
        <Reveal className="flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-ink/55">08 — Terms &amp; conditions</p>
            <h2 className="mt-4 max-w-2xl font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]">
              The eight clauses.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-ink/70">
            These are the same terms Aliya sends on WhatsApp. By booking, you
            agree to all eight.
          </p>
        </Reveal>

        <Reveal className="mt-8" delay={0.05}>
          <Accordion items={items} defaultOpen="term-1" />
        </Reveal>

        <Reveal as="p" className="mt-6 text-sm text-ink/55" y={12}>
          Deposit is refundable subject to the terms above. Late returns
          without notice incur RM65/day.
        </Reveal>
      </div>
    </section>
  );
}
