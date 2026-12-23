import { ImageResponse } from "next/og";
import { Chip, OG_SIZE, OgCard } from "@/lib/og/card";

export const alt = "Aster Mobile: compare phones by real specs and pick a plan";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The default link preview for every page that has no image of its own. */
export default function Image() {
  return new ImageResponse(
    (
      <OgCard
        eyebrow="Phones and unlimited plans"
        title="Compare 1,200+ phones by real specs"
        footer={
          <>
            <Chip>Filters over real specs</Chip>
            <Chip>Plan comparison</Chip>
            <Chip>Deals and checkout</Chip>
          </>
        }
      />
    ),
    size,
  );
}
