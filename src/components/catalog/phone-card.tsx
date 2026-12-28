import { DeviceTile, type DeviceTileProps } from "@aster/react";
import Link from "next/link";
import type { PhoneSummary } from "@/lib/catalog/queries";
import { INSTALLMENT_MONTHS, formatStorage, monthlyInstallment } from "@/lib/format";
import { DeviceImage } from "./device-image";

type Props = Pick<DeviceTileProps, "headingLevel"> & {
  phone: PhoneSummary;
  badge?: React.ReactNode;
  /** Load the image now; "high" also gives it fetch priority (LCP). */
  imageLoading?: "lazy" | "eager" | "high";
};

export function PhoneCard({ phone, badge, imageLoading = "lazy", headingLevel }: Props) {
  const storage =
    phone.minStorageGb === phone.maxStorageGb
      ? formatStorage(phone.minStorageGb)
      : `${formatStorage(phone.minStorageGb)}–${formatStorage(phone.maxStorageGb)}`;

  return (
    <DeviceTile
      brand={phone.brandName}
      name={phone.model}
      href={`/phones/${phone.slug}`}
      linkAs={Link}
      headingLevel={headingLevel}
      image={
        <DeviceImage
          imageKey={phone.colors[0].imageKey}
          alt=""
          sizes="(min-width: 1280px) 280px, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
          eager={imageLoading !== "lazy"}
          highPriority={imageLoading === "high"}
        />
      }
      promo={badge}
      specs={[
        ...(phone.has5g ? ["5G"] : []),
        storage,
        `${phone.displayInches}"`,
        `${phone.batteryMah.toLocaleString("en-US")} mAh`,
      ]}
      colors={phone.colors}
      price={{ cents: phone.basePriceCents }}
      installment={{ cents: monthlyInstallment(phone.basePriceCents), months: INSTALLMENT_MONTHS }}
    />
  );
}
