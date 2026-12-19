import Link from "next/link";
import type { PhoneSummary } from "@/lib/catalog/queries";
import { formatPrice, formatStorage, monthlyInstallment } from "@/lib/format";
import { ColorSwatches } from "./color-swatches";
import { DeviceImage } from "./device-image";

type Props = {
  phone: PhoneSummary;
  badge?: React.ReactNode;
  /** Load the image now; "high" also gives it fetch priority (LCP). */
  imageLoading?: "lazy" | "eager" | "high";
};

export function PhoneCard({ phone, badge, imageLoading = "lazy" }: Props) {
  const storage =
    phone.minStorageGb === phone.maxStorageGb
      ? formatStorage(phone.minStorageGb)
      : `${formatStorage(phone.minStorageGb)}–${formatStorage(phone.maxStorageGb)}`;

  return (
    <article className="group relative flex flex-col rounded-2xl border border-line bg-white p-4 transition-shadow hover:shadow-lg hover:shadow-brand-900/5">
      <div className="relative mb-3 aspect-[4/5] overflow-hidden rounded-xl bg-surface">
        <DeviceImage
          imageKey={phone.colors[0].imageKey}
          alt=""
          sizes="(min-width: 1280px) 280px, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
          eager={imageLoading !== "lazy"}
          highPriority={imageLoading === "high"}
          className="size-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {badge && <div className="absolute left-2 top-2 right-2">{badge}</div>}
      </div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{phone.brandName}</p>
      <h3 className="mt-0.5 font-semibold leading-snug">
        <Link href={`/phones/${phone.slug}`} className="after:absolute after:inset-0">
          {phone.model}
        </Link>
      </h3>
      <ul className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted">
        {phone.has5g && <li className="rounded bg-brand-50 px-1.5 py-0.5 font-medium text-brand-700">5G</li>}
        <li className="rounded bg-surface px-1.5 py-0.5">{storage}</li>
        <li className="rounded bg-surface px-1.5 py-0.5">{phone.displayInches}&quot;</li>
        <li className="rounded bg-surface px-1.5 py-0.5">{phone.batteryMah.toLocaleString("en-US")} mAh</li>
      </ul>
      <div className="mt-3">
        <ColorSwatches colors={phone.colors} max={5} />
      </div>
      <div className="mt-auto pt-4">
        <p className="text-lg font-semibold">{formatPrice(phone.basePriceCents)}</p>
        <p className="text-xs text-muted">
          or {formatPrice(monthlyInstallment(phone.basePriceCents))}/mo for 24 mo
        </p>
      </div>
    </article>
  );
}
