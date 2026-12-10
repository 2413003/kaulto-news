import Image from "next/image";
import type { Photo } from "@/content/types";
import { type ImageSlot, sizesFor } from "./sizes";

interface PictureProps {
  photo: Photo;
  /** Which layout slot the picture fills; it decides the `sizes` attribute. See ./sizes. */
  slot: ImageSlot;
  alt: string;
  quality?: 60 | 75;
  /** "lcp" marks the one image the first paint is waiting for. */
  loading?: "lazy" | "eager" | "lcp";
}

/** A photograph that fills its (positioned) parent, cropped around its focal point. */
export function Picture({ photo, slot, alt, quality = 75, loading = "lazy" }: PictureProps) {
  return (
    <Image
      // The path alone: passing the import object would also send its blur
      // placeholder to the browser for every picture. The box behind each
      // picture is already painted in the photograph's dominant colour.
      src={photo.image.src}
      alt={alt}
      fill
      sizes={sizesFor(slot, photo)}
      quality={quality}
      loading={loading === "lazy" ? "lazy" : "eager"}
      preload={loading === "lcp"}
      fetchPriority={loading === "lcp" ? "high" : undefined}
      style={{ objectFit: "cover", objectPosition: `${photo.focal[0]}% ${photo.focal[1]}%` }}
    />
  );
}
