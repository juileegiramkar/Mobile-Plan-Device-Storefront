import { getImageProps } from "next/image";

type Props = {
  imageKey: string;
  alt: string;
  sizes: string;
  className?: string;
  /** Load now instead of lazily (images above the fold). */
  eager?: boolean;
  /** Ask the browser to fetch this first (the LCP image). */
  highPriority?: boolean;
};

/**
 * Generated product render, served through the Next.js image optimizer as
 * AVIF or WebP. Uses getImageProps and a plain <img> rather than <Image>, so
 * product grids render no client component per card and hydrate faster.
 */
export function DeviceImage({ imageKey, alt, sizes, className, eager, highPriority }: Props) {
  const { props } = getImageProps({
    src: `/generated/${imageKey}.png`,
    alt,
    width: 800,
    height: 1000,
    sizes,
    quality: 60,
    loading: eager || highPriority ? "eager" : "lazy",
    fetchPriority: highPriority ? "high" : undefined,
  });
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt is in props
  return <img {...props} className={className} />;
}
