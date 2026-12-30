import { BOOKING_STEPS } from "@/data/site";
import Reveal from "./Reveal";

export default function BookingSteps() {
  return (
    <section
      aria-label="How booking works"
      className="relative border-b border-ink/10 bg-cream py-24 md:py-32"
    >
      <div className="shell">
        <Reveal className="flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-ink/55">07 — How it works</p>
            <h2 className="mt-4 max-w-2xl font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]">
              Four steps.
              <br />
              <em className="italic">One WhatsApp thread.</em>
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-ink/70">
            No accounts, no payment gateway. You send the message, Aliya
            confirms the dates, and the kit is yours for the rental.
          </p>
        </Reveal>

        <Reveal
          as="ol"
          stagger
          className="mt-10 grid gap-px overflow-hidden rounded-[28px] border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-4"
        >
          {BOOKING_STEPS.map((step) => (
            <li key={step.n} className="flex flex-col gap-8 bg-cream p-6 md:p-8">
              <span className="font-mono text-[11px] tracking-[0.16em] text-ink/45">
                {step.n}
              </span>
              <div>
                <h3 className="font-display text-[1.85rem] leading-none">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-ink/70">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </Reveal>

        <Reveal as="p" className="mt-5 text-sm text-ink/60" y={12}>
          Booking is confirmed only when the RM50 deposit is received and the
          dates are marked in Aliya&apos;s calendar.
        </Reveal>
      </div>
    </section>
  );
}
