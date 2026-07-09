"use client";

import { useState } from "react";
import MediaLightbox, { type LightboxItem } from "./MediaLightbox";

type Props = {
  photos: string[];
  videoUrl?: string | null;
  nom: string;
  locale: string;
};

export default function ApartmentGallery({ photos, videoUrl, nom, locale }: Props) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  if (photos.length === 0 && !videoUrl) {
    return (
      <div className="grid grid-cols-2 gap-2 md:gap-3 my-8 md:my-10 aspect-[4/5] md:aspect-[21/9]">
        <div className="placeholder-gradient image-zoom" />
        <div className="grid grid-rows-2 gap-2 md:gap-3">
          <div className="placeholder-gradient image-zoom" />
          <div className="grid grid-cols-2 gap-2 md:gap-3">
            <div className="placeholder-gradient image-zoom" />
            <div className="placeholder-gradient image-zoom" />
          </div>
        </div>
      </div>
    );
  }

  const items: LightboxItem[] = [
    ...photos.map((url) => ({ type: "image" as const, url })),
    ...(videoUrl ? [{ type: "video" as const, url: videoUrl }] : []),
  ];

  const hero = photos[0];
  const rest = photos.slice(1);

  function openAt(i: number) {
    setLightboxIndex(i);
    setLightboxOpen(true);
  }

  return (
    <div className="my-8 md:my-10 -mx-6 md:mx-0">
      {hero && (
        <div
          className="aspect-[4/5] md:aspect-[16/9] overflow-hidden placeholder-gradient image-zoom cursor-pointer"
          onClick={() => openAt(0)}
        >
          <img
            src={hero}
            alt={`Photo — ${nom}`}
            className="w-full h-full object-cover"
            loading="eager"
          />
        </div>
      )}

      {(rest.length > 0 || videoUrl) && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 mt-2 md:mt-3">
          {rest.map((url, i) => (
            <div
              key={url}
              className="aspect-[4/5] overflow-hidden placeholder-gradient image-zoom cursor-pointer"
              onClick={() => openAt(i + 1)}
            >
              <img
                src={url}
                alt={`Photo — ${nom}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          ))}

          {videoUrl && (
            <div
              className="aspect-[4/5] overflow-hidden placeholder-gradient cursor-pointer relative flex items-center justify-center bg-[var(--foreground)]/5"
              onClick={() => openAt(photos.length)}
            >
              <div className="flex flex-col items-center gap-3 text-[var(--foreground)]">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="1.2" />
                  <polygon points="10,8 17,12 10,16" />
                </svg>
                <span className="tracking-caps-wide text-xs">
                  {locale === "fr" ? "Regarder la vidéo" : "Watch video"}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {lightboxOpen && (
        <MediaLightbox
          items={items}
          startIndex={lightboxIndex}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxOpen(false)}
          alt={nom}
        />
      )}
    </div>
  );
}
