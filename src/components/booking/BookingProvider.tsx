"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  bagTotals,
  findBagOverlap,
  loadBag,
  saveBag,
  type BagItem,
  type BagTotals,
} from "@/lib/storage";
import { formatRangeShort } from "@/lib/dates";

interface BookingContextValue {
  items: BagItem[];
  totals: BagTotals;
  count: number;
  /** Returns false (and announces why) when the dates overlap a bag item. */
  addItem: (item: BagItem) => boolean;
  removeItem: (id: string) => void;
  clearBag: () => void;
  isOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  hydrated: boolean;
  notice: string | null;
  announce: (message: string) => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BagItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setItems(loadBag());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (hydrated) saveBag(items);
  }, [items, hydrated]);

  useEffect(() => {
    return () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  const announce = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 3400);
  }, []);

  const addItem = useCallback(
    (item: BagItem): boolean => {
      const conflict = findBagOverlap(items, item);
      if (conflict) {
        announce(
          `Those dates overlap your ${conflict.cameraName} (${formatRangeShort(
            conflict.start,
            conflict.end,
          )}). Remove it or pick different dates.`,
        );
        return false;
      }
      setItems((previous) => {
        if (findBagOverlap(previous, item)) return previous;
        const exists = previous.some((entry) => entry.id === item.id);
        if (exists) {
          return previous.map((entry) => (entry.id === item.id ? item : entry));
        }
        return [...previous, item];
      });
      setIsOpen(true);
      return true;
    },
    [items, announce],
  );

  const removeItem = useCallback((id: string) => {
    setItems((previous) => previous.filter((entry) => entry.id !== id));
  }, []);

  const clearBag = useCallback(() => setItems([]), []);
  const openBag = useCallback(() => setIsOpen(true), []);
  const closeBag = useCallback(() => setIsOpen(false), []);

  const totals = useMemo(() => bagTotals(items), [items]);

  const value = useMemo<BookingContextValue>(
    () => ({
      items,
      totals,
      count: items.length,
      addItem,
      removeItem,
      clearBag,
      isOpen,
      openBag,
      closeBag,
      hydrated,
      notice,
      announce,
    }),
    [
      items,
      totals,
      addItem,
      removeItem,
      clearBag,
      isOpen,
      openBag,
      closeBag,
      hydrated,
      notice,
      announce,
    ],
  );

  return (
    <BookingContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[90] flex justify-center px-4"
      >
        {notice ? (
          <p className="rounded-full border border-ink/10 bg-ink px-5 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-cream shadow-lg">
            {notice}
          </p>
        ) : null}
      </div>
    </BookingContext.Provider>
  );
}

export function useBooking(): BookingContextValue {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error("useBooking must be used inside BookingProvider");
  }
  return context;
}
