"use client";

import Image from "next/image";

interface CardSlotProps {
  codeLabel: string;
  name?: string;
  imageUrl?: string | null;
  ownedQuantity?: number;
  highlighted?: boolean;
  onClick?: () => void;
}

export function CardSlot({
  codeLabel,
  name,
  imageUrl,
  ownedQuantity = 0,
  highlighted = false,
  onClick,
}: CardSlotProps) {
  const isOwned = ownedQuantity > 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-4 text-center focus:outline-none"
    >
      <div
        className={`relative flex aspect-[337/472] w-full items-center justify-center overflow-hidden bg-[#d9d9d9] transition-all duration-200 ${
          highlighted
            ? "border border-[#fa0000] shadow-[0_0_45px_0_#eb0000,0_0_18px_0_#eb0000]"
            : "border border-transparent group-hover:border-[#fa0000] group-hover:shadow-[0_0_32px_0_rgba(235,0,0,0.75)]"
        }`}
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={name ?? codeLabel}
            fill
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 22vw"
            className={`object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
              isOwned ? "" : "opacity-55 grayscale"
            }`}
          />
        ) : (
          <Image
            src="/assets/question-lg.svg"
            alt="Carta no descubierta"
            width={110}
            height={110}
            className="h-24 w-24 object-contain opacity-90 transition-transform duration-200 group-hover:scale-110"
          />
        )}

        {ownedQuantity > 1 && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-black/80 px-2.5 py-0.5 text-sm font-bold text-[#f4b743]">
            x{ownedQuantity}
          </span>
        )}
      </div>

      <div className="flex flex-col items-center">
        <span className="text-2xl font-bold tracking-[-0.02em] text-white md:text-[28px]">
          {codeLabel}
        </span>
        {name && (
          <span className="text-sm font-medium text-zinc-400">{name}</span>
        )}
      </div>
    </button>
  );
}
