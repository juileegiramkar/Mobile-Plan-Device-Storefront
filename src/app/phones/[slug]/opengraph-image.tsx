import { formatPrice } from "@aster/react";
import { ImageResponse } from "next/og";
import { getPhone } from "@/lib/catalog/queries";
import { monthlyInstallment } from "@/lib/format";
import { Chip, OG_SIZE, OgCard, PhoneOutline } from "@/lib/og/card";

export const alt = "Phone price and key specs at Aster Mobile";
export const size = OG_SIZE;
export const contentType = "image/png";

/** A link preview per phone: name, price and the specs people compare first. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const phone = await getPhone(slug);
  if (!phone) return new Response("Not found", { status: 404 });

  const specs = [
    `${phone.displayInches}" display`,
    `${phone.batteryMah.toLocaleString("en-US")} mAh`,
    phone.has5g ? "5G" : "4G LTE",
  ];
  return new ImageResponse(
    (
      <OgCard
        eyebrow={`From ${formatPrice(phone.basePriceCents)} or ${formatPrice(monthlyInstallment(phone.basePriceCents))}/mo`}
        title={phone.name}
        footer={specs.map((spec) => (
          <Chip key={spec}>{spec}</Chip>
        ))}
        aside={<PhoneOutline color={phone.colors[0]?.swatch ?? "#16151d"} />}
      />
    ),
    size,
  );
}
