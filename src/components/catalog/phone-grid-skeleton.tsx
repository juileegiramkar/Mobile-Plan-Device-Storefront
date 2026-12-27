import { CardGrid, DeviceTileSkeleton } from "@aster/react";

export function PhoneGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <CardGrid label="Loading phones" cardWidth="narrow">
      {Array.from({ length: count }, (_, i) => (
        <DeviceTileSkeleton key={i} />
      ))}
    </CardGrid>
  );
}
