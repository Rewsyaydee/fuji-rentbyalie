import { describe, expect, it } from "vitest";
import { buildBookingMessage, buildWhatsAppUrl } from "./whatsapp";

const baseItem = {
  cameraName: "Fujifilm X-M5 Kit",
  start: "2027-01-10",
  end: "2027-01-12",
  days: 3,
  ratePerDay: 60,
  rentalSubtotal: 180,
  deposit: 50,
  total: 230,
  logisticsLabel: "Self-Pickup (Bandar Bukit Puchong 2)",
};

describe("buildBookingMessage", () => {
  it("matches the exact WhatsApp checkout template", () => {
    const message = buildBookingMessage({
      items: [baseItem],
      name: "Prince Shelby",
      note: "Sekinchan sunset shoot",
    });

    expect(message).toBe(
      [
        "Hi Fuji.rentbyAlie! I'd like to book:",
        "• Item: Fujifilm X-M5 Kit",
        "• Dates: 10 Jan 2027 – 12 Jan 2027 (3 days)",
        "• Pickup: Self-Pickup (Bandar Bukit Puchong 2)",
        "• Rental Rate: RM60/day × 3 = RM180 (pay at pickup)",
        "• Refundable Deposit: RM50 (pay to lock date)",
        "• Total: RM230",
        "• Name: Prince Shelby",
        "• Note: Sekinchan sunset shoot",
        "• T&C Agreed: Yes",
        "Please confirm if these dates are free before I send the DuitNow QR deposit.",
      ].join("\n"),
    );
  });

  it("fills an em dash when no note is given and uses 'day' for a single day", () => {
    const message = buildBookingMessage({
      items: [
        {
          ...baseItem,
          end: "2027-01-10",
          days: 1,
          ratePerDay: 65,
          rentalSubtotal: 65,
          total: 115,
          logisticsLabel: "Lalamove (paid by customer)",
        },
      ],
      name: "Aliya",
    });

    expect(message).toContain("• Dates: 10 Jan 2027 – 10 Jan 2027 (1 day)");
    expect(message).toContain("• Pickup: Lalamove (paid by customer)");
    expect(message).toContain("• Note: —");
  });

  it("appends a second item as its own block", () => {
    const message = buildBookingMessage({
      items: [baseItem, { ...baseItem, start: "2027-02-01", end: "2027-02-02" }],
      name: "Prince",
    });
    expect(message.match(/• Item:/g)).toHaveLength(2);
  });
});

describe("buildWhatsAppUrl", () => {
  it("points at the owner's number and URI-encodes the message", () => {
    const message = buildBookingMessage({ items: [baseItem], name: "Prince" });
    const url = buildWhatsAppUrl(message);

    expect(url.startsWith("https://wa.me/60123709024?text=")).toBe(true);
    expect(url).not.toContain("\n");
    expect(decodeURIComponent(url.split("text=")[1])).toBe(message);
  });
});
