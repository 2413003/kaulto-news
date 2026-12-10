import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import type { Photo } from "@/content/types";
import { type ImageSlot, sourcesFor } from "./sizes";
import styles from "./Picture.module.css";

interface PictureProps {
  photo: Photo;
  slot: ImageSlot;
  alt: string;
  quality?: 60 | 75;
  /** "lcp" marks the one image the first paint is waiting for. */
  loading?: "lazy" | "eager" | "lcp";
}

/**
 * A photograph that fills its (positioned) parent, cropped around its focal point.
 *
 * The slot decides the file as well as the size: where a slot is tall on some
 * screens and wide on others the picture is art-directed, the 4:5 master for the
 * tall boxes and the full frame for the wide ones. See ./sizes.
 */
export function Picture({ photo, slot, alt, quality = 75, loading = "lazy" }: PictureProps) {
  const focal = `${photo.focal[0]}% ${photo.focal[1]}%`;
  const eager = loading !== "lazy";
  const sources = sourcesFor(slot, photo);
  const fallback = sources[sources.length - 1];

  if (sources.length === 1) {
    return (
      <Image
        // The path alone: passing the import object would also send its blur
        // placeholder to the browser for every picture. The box behind each
        // picture is already painted in the photograph's dominant colour.
        src={fallback.image.src}
        alt={alt}
        fill
        sizes={fallback.sizes}
        quality={quality}
        loading={eager ? "eager" : "lazy"}
        preload={loading === "lcp"}
        fetchPriority={loading === "lcp" ? "high" : undefined}
        // The 4:5 master is already cut around the focal point.
        style={{ objectPosition: fallback.image === photo.portrait ? "50% 50%" : focal }}
      />
    );
  }

  const shared = {
    alt,
    fill: true,
    quality,
    loading: eager ? "eager" : "lazy",
    fetchPriority: loading === "lcp" ? "high" : undefined,
  } as const;
  const img = getImageProps({ ...shared, src: fallback.image.src, sizes: fallback.sizes });

  return (
    <picture>
      {sources.slice(0, -1).map((source) => {
        const { props } = getImageProps({ ...shared, src: source.image.src, sizes: source.sizes });
        return <source key={source.media} media={source.media ?? undefined} srcSet={props.srcSet} sizes={props.sizes} />;
      })}
      <img
        {...img.props}
        alt={alt}
        className={styles.art}
        style={{ ...img.props.style, "--focal": focal } as CSSProperties}
      />
    </picture>
  );
}
