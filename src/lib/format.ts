export const INSTALLMENT_MONTHS = 24;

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
