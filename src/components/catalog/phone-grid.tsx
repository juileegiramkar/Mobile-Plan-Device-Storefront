import type { PhoneSummary } from "@/lib/catalog/queries";
import { PhoneCard } from "./phone-card";

type Props = {
  phones: PhoneSummary[];
  /** Renders a promotion badge for a phone, if one applies. */
  badgeFor?: (phone: PhoneSummary) => React.ReactNode;
  /** Leading images to load eagerly (above the fold); the first two also get fetch priority. */
  eagerImages?: number;
};

export function PhoneGrid({ phones, badgeFor, eagerImages = 0 }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {phones.map((phone, i) => (
        <li key={phone.id} className="flex">
          <div className="w-full">
            <PhoneCard
              phone={phone}
              badge={badgeFor?.(phone)}
              imageLoading={i < Math.min(2, eagerImages) ? "high" : i < eagerImages ? "eager" : "lazy"}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
