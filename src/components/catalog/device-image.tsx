import Image from "next/image";

type Props = {
  imageKey: string;
  alt: string;
  sizes: string;
  className?: string;
  preload?: boolean;
};

/** Generated product render, served through the Next.js image optimizer. */
export function DeviceImage({ imageKey, alt, sizes, className, preload }: Props) {
  return (
    <Image
      src={`/generated/${imageKey}.png`}
      alt={alt}
      width={800}
      height={1000}
      sizes={sizes}
      preload={preload}
      loading={preload ? "eager" : undefined}
      fetchPriority={preload ? "high" : undefined}
      className={className}
    />
  );
}
