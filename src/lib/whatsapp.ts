import { formatDateShort } from "./dates";

export interface WhatsAppItem {
  cameraName: string;
  start: string;
  end: string;
  days: number;
  ratePerDay: number;
  rentalSubtotal: number;
  deposit: number;
  total: number;
  logisticsLabel: string;
}

export interface WhatsAppPayload {
  items: WhatsAppItem[];
  name: string;
  note?: string;
}

/**
 * Builds the pre-filled WhatsApp checkout message.
 * Single-item output matches the brief's template line for line.
 */
export function buildBookingMessage({
  items,
  name,
  note,
}: WhatsAppPayload): string {
  const lines: string[] = ["Hi Fuji.rentbyAlie! I'd like to book:"];

  items.forEach((item, index) => {
    if (index > 0) lines.push("");
    const dayWord = item.days === 1 ? "day" : "days";
    lines.push(`• Item: ${item.cameraName}`);
    lines.push(
      `• Dates: ${formatDateShort(item.start)} – ${formatDateShort(item.end)} (${item.days} ${dayWord})`,
    );
    lines.push(`• Pickup: ${item.logisticsLabel}`);
    lines.push(
      `• Rental Rate: RM${item.ratePerDay}/day × ${item.days} = RM${item.rentalSubtotal} (pay at pickup)`,
    );
    lines.push(`• Refundable Deposit: RM${item.deposit} (pay to lock date)`);
    lines.push(`• Total: RM${item.total}`);
  });

  lines.push(`• Name: ${name.trim()}`);
  lines.push(`• Note: ${note && note.trim() ? note.trim() : "—"}`);
  lines.push("• T&C Agreed: Yes");
  lines.push(
    "Please confirm if these dates are free before I send the DuitNow QR deposit.",
  );

  return lines.join("\n");
}

export function buildWhatsAppUrl(
  message: string,
  phoneNumber = "60123709024",
): string {
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
}
