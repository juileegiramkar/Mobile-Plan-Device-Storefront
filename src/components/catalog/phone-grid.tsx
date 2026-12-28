import { CardGrid, type DeviceTileProps } from "@aster/react";
import type { PhoneSummary } from "@/lib/catalog/queries";
import { PhoneCard } from "./phone-card";

type Props = Pick<DeviceTileProps, "headingLevel"> & {
  phones: PhoneSummary[];
  /** Renders a promotion badge for a phone, if one applies. */
  badgeFor?: (phone: PhoneSummary) => React.ReactNode;
  /** Leading images to load eagerly (above the fold); the first two also get fetch priority. */
  eagerImages?: number;
};

export function PhoneGrid({ phones, badgeFor, eagerImages = 0, headingLevel }: Props) {
  return (
    <CardGrid label="Phones" cardWidth="narrow">
      {phones.map((phone, i) => (
        <PhoneCard
          key={phone.id}
          phone={phone}
          badge={badgeFor?.(phone)}
          headingLevel={headingLevel}
          imageLoading={i < Math.min(2, eagerImages) ? "high" : i < eagerImages ? "eager" : "lazy"}
        />
      ))}
    </CardGrid>
  );
}
