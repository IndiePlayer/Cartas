"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { useState } from "react";
import { getYouTubeVideoId } from "@/lib/youtube";

interface CardSlotProps {
  codeLabel: string;
  name?: string;
  franchise?: string;
  imageUrl?: string | null;
  rarity?: string | null;
  ownedQuantity?: number;
  highlighted?: boolean;
  revealed?: boolean;
  eagerlyLoadImage?: boolean;
  onClick?: () => void;
}

interface GlowColors {
  primary: string;
  secondary: string;
}

const RARITY_GLOW: Record<string, string> = {
  comun: "#a1a1aa",
  común: "#a1a1aa",
  common: "#a1a1aa",
  rara: "#38bdf8",
  raro: "#38bdf8",
  rare: "#38bdf8",
  holo: "#2dd4bf",
  epic: "#c084fc",
  legendaria: "#fbbf24",
  legendary: "#fbbf24",
  original: "#fb7185",
};

const FRANCHISE_GLOW: Array<{
  matches: string[];
  primary: string;
  secondary: string;
}> = [
  { matches: ["fnaf", "five nights at freddy"], primary: "#2563eb", secondary: "#38bdf8" },
  { matches: ["naruto"], primary: "#ff7a00", secondary: "#ffd43b" },
  { matches: ["pokemon"], primary: "#ef233c", secondary: "#fb7185" },
  { matches: ["dragon ball", "dragonball"], primary: "#d1d5db", secondary: "#ffffff" },
  { matches: ["one piece"], primary: "#ef3340", secondary: "#f5c451" },
  { matches: ["demon slayer", "kimetsu"], primary: "#34d399", secondary: "#dc2626" },
  { matches: ["attack on titan", "shingeki"], primary: "#a16207", secondary: "#b91c1c" },
  { matches: ["minecraft"], primary: "#4ade80", secondary: "#a16207" },
  { matches: ["sonic"], primary: "#38bdf8", secondary: "#facc15" },
];

function normalize(value?: string | null) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getUniqueFranchiseGlow(franchise: string): GlowColors {
  const hash = [...franchise].reduce(
    (value, character) => (value * 31 + character.charCodeAt(0)) >>> 0,
    7
  );
  const hue = hash % 360;
  return {
    primary: `hsl(${hue} 82% 64%)`,
    secondary: `hsl(${(hue + 28) % 360} 88% 54%)`,
  };
}

function getGlowColors(
  franchise: string | undefined,
  rarity: string | null | undefined,
  isOwned: boolean
): GlowColors {
  if (!isOwned) return { primary: "#ef4444", secondary: "#7f1d1d" };

  const normalizedFranchise = normalize(franchise);
  const franchiseTheme = FRANCHISE_GLOW.find(({ matches }) =>
    matches.some((match) => normalizedFranchise.includes(match))
  );
  if (franchiseTheme) {
    return {
      primary: franchiseTheme.primary,
      secondary: franchiseTheme.secondary,
    };
  }

  if (normalizedFranchise) return getUniqueFranchiseGlow(normalizedFranchise);

  const rarityColor = RARITY_GLOW[normalize(rarity)] ?? "#ef4444";
  return { primary: rarityColor, secondary: rarityColor };
}

export function CardSlot({
  codeLabel,
  name,
  franchise,
  imageUrl,
  rarity,
  ownedQuantity = 0,
  highlighted = false,
  revealed = false,
  eagerlyLoadImage = false,
  onClick,
}: CardSlotProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const isOwned = ownedQuantity > 0;
  const imageVideoId = imageUrl ? getYouTubeVideoId(imageUrl) : null;
  const imageIsVideo = Boolean(imageVideoId);
  const youtubePosterUrl =
    isOwned && imageVideoId
      ? `https://i.ytimg.com/vi/${imageVideoId}/hqdefault.jpg`
      : null;
  const cardImageUrl =
    isOwned && imageUrl && !imageIsVideo && failedImageUrl !== imageUrl
      ? imageUrl
      : youtubePosterUrl && failedImageUrl !== youtubePosterUrl
        ? youtubePosterUrl
        : null;
  const glow = getGlowColors(franchise, rarity, isOwned);

  return (
    <div
      className={`card-slot group ${highlighted ? "card-slot-selected" : ""}`}
      style={
        {
          "--card-glow": glow.primary,
          "--card-glow-secondary": glow.secondary,
        } as CSSProperties
      }
    >
      <div className="card-slot-media">
        <button
          type="button"
          onClick={onClick}
          aria-pressed={highlighted}
          aria-label={
            isOwned
              ? `${codeLabel}: ${name ?? "carta descubierta"}`
              : `${codeLabel}: carta sin descubrir`
          }
          className="card-slot-art-button"
        >
          <span className="card-art">
            {cardImageUrl ? (
              <Image
                src={cardImageUrl}
                alt={name ?? codeLabel}
                fill
                sizes="(max-width: 640px) 88vw, (max-width: 1024px) 42vw, 22vw"
                className={`card-art-image ${revealed ? "card-reveal" : ""}`}
                unoptimized
                loading={eagerlyLoadImage ? "eager" : "lazy"}
                onError={() => setFailedImageUrl(cardImageUrl)}
              />
            ) : (
              <span className="card-back" aria-hidden="true">
                <Image
                  src="/assets/question-lg.svg"
                  alt=""
                  width={84}
                  height={84}
                  loading={eagerlyLoadImage ? "eager" : "lazy"}
                  className="h-16 w-16 object-contain opacity-75 transition-transform duration-300 group-hover:scale-110"
                />
                <span className="card-back-label">
                  {isOwned ? "Imagen no disponible" : "Sobre cerrado"}
                </span>
              </span>
            )}
            {isOwned && ownedQuantity > 1 && (
              <span className="card-quantity">×{ownedQuantity}</span>
            )}
          </span>
        </button>

      </div>

      <button
        type="button"
        onClick={onClick}
        aria-pressed={highlighted}
        className="card-caption card-caption-button"
      >
        <span className="card-code">{codeLabel}</span>
        {isOwned && name && <span className="card-name">{name}</span>}
        {!isOwned && <span className="card-name">Carta sin descubrir</span>}
      </button>
    </div>
  );
}
