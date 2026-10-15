import { describe, expect, it } from "vitest";
import { redactPersonalData } from "./redact";

describe("redactPersonalData", () => {
  it("removes Nigerian phone numbers in common formats", () => {
    for (const phone of ["08031234567", "0803-123-4567", "0803 123 4567", "+234 803 123 4567", "2348031234567", "07012345678"]) {
      expect(redactPersonalData(`Call ${phone} now`), phone).toBe("Call [phone removed] now");
    }
  });

  it("removes emails and links including WhatsApp links", () => {
    expect(redactPersonalData("Mail ada@shop.ng or visit https://shop.ng/p?id=1 or wa.me/2348031234567")).toBe(
      "Mail [email removed] or visit [link removed] or [link removed]",
    );
  });

  it("removes international numbers written with a plus sign", () => {
    expect(redactPersonalData("Reach me on +44 7911 123456")).toBe("Reach me on [phone removed]");
  });

  it("keeps product details that only look like numbers", () => {
    const text = "iPhone 13 128GB 256GB 512GB, SM-A145F, 12 months warranty, 10000mAh";
    expect(redactPersonalData(text)).toBe(text);
  });
});
