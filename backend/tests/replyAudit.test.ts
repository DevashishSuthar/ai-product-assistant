import { describe, expect, it } from "vitest";
import { auditReply, type CatalogProduct } from "../src/utils/replyAudit";

const base = { material: null, color: null, status: "active" };
const catalog: CatalogProduct[] = [
  { ...base, name: "Heavyweight Oversized Hoodie - Black", category: "Hoodies & Sweatshirts", price: 4499, fit: "Oversized", description: "420 GSM brushed-back fleece.", sizeStock: { S: 6, M: 14, XL: 7 } },
  { ...base, name: "Zip-Up Hoodie - Washed Charcoal", category: "Hoodies & Sweatshirts", price: 4999, fit: "Boxy", description: "Cropped boxy body.", sizeStock: { S: 5, M: 8, XXL: 0 } },
  { ...base, name: "Evolve Oversized Tshirt", category: "T-Shirts", price: 849, fit: "Oversized", description: "Relaxed oversized fit.", sizeStock: { S: 5, M: 2, L: 0, XL: 10 } },
  { ...base, name: "Parachute Pants - Black", category: "Bottoms", price: 3999, fit: "Baggy", description: "Very wide leg, drawcord waist.", sizeStock: { "28": 0, "30": 6 } },
  { ...base, name: "Quilted Liner Jacket - Olive", category: "Jackets", price: 6999, fit: "Relaxed", description: "Snap front, olive ripstop.", sizeStock: { M: 6 } },
];
const allowedContacts = ["support@nexcart.com", "+919876543210"];
const types = (reply: string) => auditReply(reply, catalog, { allowedContacts }).map(i => i.type);

describe("auditReply", () => {
  it("accepts a correct answer", () => {
    const reply = "**Heavyweight Oversized Hoodie - Black** is ₹4,499 in S, M, XL. Email support@nexcart.com.";
    expect(types(reply)).toEqual([]);
  });

  it("flags a price that is not in the catalog", () => {
    expect(types("The hoodie costs ₹4,999 less 10%: ₹4,100.")).toEqual(["unknown_price"]);
  });

  it("flags invented contact details but not the configured ones", () => {
    expect(types("Write to support@streetwear.in or call +91 98765 00000.")).toEqual(["unknown_contact", "unknown_contact"]);
    expect(types("WhatsApp +91 98765 43210 or email Support@NexCart.com")).toEqual([]);
  });

  it("flags 'we don't have oversized t-shirts' when one exists", () => {
    expect(types("We don’t have any oversized‑fit T‑shirts in the live catalog data.")).toEqual(["false_unavailable"]);
    expect(types("We don't have any baggy T-shirts right now.")).toEqual([]);
  });

  it("flags a Boxy hoodie listed as an oversized choice, but not when the fit is stated", () => {
    const wrong = "Here are two oversized hoodie choices:\n\n| Product | Price |\n|---|---|\n| **Zip‑Up Hoodie – Washed Charcoal** | ₹4,999 |";
    expect(types(wrong)).toEqual(["fit_mismatch"]);
    const honest = "Here are oversized hoodie choices:\n\n- **Zip-Up Hoodie - Washed Charcoal** is boxy rather than oversized, ₹4,999.";
    expect(types(honest)).toEqual([]);
  });

  it("does not treat a pairing question as a fit claim", () => {
    const reply = "Pieces that pair with an oversized hoodie:\n- **Parachute Pants - Black** - baggy, very wide leg.";
    expect(types(reply)).toEqual([]);
  });

  it("flags sold-out and unknown sizes in table rows and 'sizes' phrases", () => {
    expect(types("| **Evolve Oversized Tshirt** | Black | ₹849 | S, M, L, XL |")).toEqual(["size_not_in_stock"]);
    expect(types("**Parachute Pants - Black** is ₹3,999 in sizes 28, 30.")).toEqual(["size_not_in_stock"]);
    expect(types("| **Evolve Oversized Tshirt** | Black | ₹849 | S, M, XL |")).toEqual([]);
  });

  it("flags details the product data never states", () => {
    expect(types("**Parachute Pants - Black** has a tapered leg.")).toEqual(["unsupported_descriptor"]);
    expect(types("**Quilted Liner Jacket - Olive**: zip it up for a sleek look.")).toEqual(["unsupported_descriptor"]);
    expect(types("**Quilted Liner Jacket - Olive** has a snap front.")).toEqual([]);
  });
});
