"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";

export interface AccordionItem {
  id: string;
  title: string;
  body: ReactNode;
}

export default function Accordion({
  items,
  defaultOpen = null,
}: {
  items: AccordionItem[];
  defaultOpen?: string | null;
}) {
  const [open, setOpen] = useState<string | null>(defaultOpen);

  return (
    <div className="border-t border-ink/15">
      {items.map((item) => {
        const isOpen = open === item.id;
        const panelId = `accordion-panel-${item.id}`;
        return (
          <div key={item.id} className="border-b border-ink/15">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left"
              >
                <span className="font-display text-[1.45rem] leading-tight md:text-[1.75rem]">
                  {item.title}
                </span>
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/20 transition-transform duration-300 ${
                    isOpen ? "rotate-45 bg-mustard" : ""
                  }`}
                >
                  <Plus size={15} />
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              hidden={!isOpen}
              className="max-w-3xl pb-6 pr-8 text-[15px] leading-relaxed text-ink/75"
            >
              {item.body}
            </div>
          </div>
        );
      })}
    </div>
  );
}
