import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { photos } from "@/content/photos";
import type { Photo } from "@/content/types";
import styles from "../prose.module.css";

export const metadata: Metadata = {
  title: "Photo credits",
  description: "Who took the photographs on Kaulto, and the licences they are used under.",
};

/** The licences ask for the author, the licence and a link back. This page is where they live. */
export default function Credits() {
  const all: Photo[] = Object.values(photos);
  return (
    <main id="main" className={`wrap ${styles.page}`}>
      <h1 className="t-xl">Photo credits</h1>
      <p className={`t-dek ${styles.intro}`}>
        The photographs on Kaulto come from Wikimedia Commons and are used under the licences
        listed here. Each has been cropped and resized, and the four Opinion pictures have also
        been converted to black and white; the change is noted beside each one. The photographers
        do not endorse Kaulto or the sample stories their pictures illustrate.
      </p>
      <ul className={styles.list}>
        {all.map((photo) => (
          <li key={photo.id} className={styles.item}>
            <div className={styles.thumb} style={{ backgroundColor: photo.color }}>
              <Image
                src={photo.image.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 48em) 144px, 96px"
                style={{ objectPosition: `${photo.focal[0]}% ${photo.focal[1]}%` }}
              />
            </div>
            <div className={styles.credit}>
              <h2>
                {photo.credit.source ? (
                  <a href={photo.credit.source} rel="noopener noreferrer">
                    {photo.credit.title}
                  </a>
                ) : (
                  photo.credit.title || photo.id
                )}
              </h2>
              <p>
                {photo.credit.artist}
                {photo.credit.licence ? (
                  <>
                    {" · "}
                    {photo.credit.licenceUrl ? (
                      <a href={photo.credit.licenceUrl} rel="license noopener noreferrer">
                        {photo.credit.licence}
                      </a>
                    ) : (
                      photo.credit.licence
                    )}
                  </>
                ) : null}
                {" · "}
                {photo.credit.changes}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <Link href="/" className={styles.back}>
        Back to today’s edition
      </Link>
    </main>
  );
}
