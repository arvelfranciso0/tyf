/** Format centavos as Philippine pesos, e.g. 15000 -> "₱150.00". */
export function formatPeso(centavos: number): string {
  return (centavos / 100).toLocaleString("en-PH", { style: "currency", currency: "PHP" });
}

/** Lowercase, hyphenated URL slug, max 60 characters. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/** Strip spaces and dashes from a PH mobile number. */
export function normalizeMobile(mobile: string): string {
  return mobile.replace(/[\s-]/g, "");
}
