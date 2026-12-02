/*
  Constants for the marketing branch (/marketing).

  Kept out of the page so the number, the prefilled message and the budget
  bands are edited in one place rather than hunted for in JSX.
*/

/**
 * WhatsApp number for the marketing branch, digits only, country code first,
 * no "+" or spaces — the format wa.me expects.
 *
 * +90 553 553 17 92. Deliberately NOT the company phone in src/lib/legal.ts:
 * that line is the legal contact, and marketing enquiries should not land on
 * it by accident. Setting this back to "" hides every WhatsApp button rather
 * than shipping a dead link.
 */
export const MARKETING_WHATSAPP_NUMBER = "905535531792";

/** Prefilled first message, in the site's language. */
export const MARKETING_WHATSAPP_MESSAGE =
  "Hi, I saw the marketing page on your site and I'd like to talk.";

/**
 * wa.me link with the message prefilled, or null if the number above is ever
 * cleared. Callers must handle null.
 */
export function whatsappHref(message: string = MARKETING_WHATSAPP_MESSAGE): string | null {
  const number = MARKETING_WHATSAPP_NUMBER.replace(/\D/g, "");
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/**
 * Monthly ad-budget bands for the lead form's select. Quoted in lira, the
 * currency businesses here actually plan ad spend in. These qualify a lead;
 * they are not prices — what Kagu charges is a conversation, never a figure
 * on this page.
 */
export const AD_BUDGET_RANGES = [
  "Not decided yet",
  "Under ₺20,000 / month",
  "₺20,000 – ₺50,000 / month",
  "₺50,000 – ₺100,000 / month",
  "Over ₺100,000 / month",
] as const;

export type AdBudgetRange = (typeof AD_BUDGET_RANGES)[number];
