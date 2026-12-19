const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const INSTALLMENT_MONTHS = 24;

export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}

/** Drops ".00" for whole-dollar amounts, e.g. "$70/mo". */
export function formatShortPrice(cents: number): string {
  return cents % 100 === 0 ? `$${(cents / 100).toLocaleString("en-US")}` : formatPrice(cents);
}

export function monthlyInstallment(cents: number): number {
  return Math.ceil(cents / INSTALLMENT_MONTHS);
}

export function formatStorage(gb: number): string {
  return gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`;
}

export function formatRam(gb: number): string {
  return gb < 1 ? `${Math.round(gb * 1024)} MB` : `${gb} GB`;
}

export function formatData(gb: number | null): string {
  return gb === null ? "Unlimited" : `${gb} GB`;
}
