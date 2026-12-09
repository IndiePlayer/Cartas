"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getYouTubeVideoId } from "@/lib/youtube";
import type { Card } from "@/types/database";

interface CardDetailModalProps {
  card: Card | null;
  isOwned: boolean;
  ownedQuantity: number;
  onClose: () => void;
}

export function CardDetailModal({
  card,
  isOwned,
  ownedQuantity,
  onClose,
}: CardDetailModalProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const [mediaTab, setMediaTab] = useState<"video" | "image">("video");
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!card) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCloseRef.current();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [card]);

  if (!card || typeof document === "undefined") return null;

  const videoFromField = card.video_url ? getYouTubeVideoId(card.video_url) : null;
  const videoFromImageField = card.image_url ? getYouTubeVideoId(card.image_url) : null;
  const youtubeId = videoFromField ?? videoFromImageField;
  const youtubeSourceUrl = videoFromField
    ? card.video_url
    : videoFromImageField
      ? card.image_url
      : null;
  const isShorts = Boolean(youtubeSourceUrl?.toLowerCase().includes("/shorts/"));
  const directVideoUrl =
    card.video_url && !videoFromField ? card.video_url : null;

  const hasStaticImage =
    Boolean(card.image_url) &&
    !videoFromImageField &&
    failedImageUrl !== card.image_url;

  const hasVideo = Boolean(youtubeId || directVideoUrl);
  const showVideo = hasVideo && (mediaTab === "video" || !hasStaticImage);

  return createPortal(
    <div
      className="card-modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "grid",
        placeItems: "center",
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCloseRef.current();
        }
      }}
    >
      <div
        className="card-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-modal-title"
        style={{
          position: "relative",
          maxHeight: "calc(100dvh - 1.5rem)",
          overflowY: "auto",
        }}
      >
        <button
          type="button"
          onClick={() => onCloseRef.current()}
          className="card-modal-close"
          aria-label="Cerrar vista de carta"
        >
          ✕
        </button>

        {isOwned ? (
          <div className="card-modal-layout">
            <div className="card-modal-stage">
              {hasVideo && hasStaticImage && (
                <div className="card-modal-tabs" role="tablist" aria-label="Tipo de vista">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={showVideo}
                    className={`card-modal-tab ${showVideo ? "is-active" : ""}`}
                    onClick={() => setMediaTab("video")}
                  >
                    Video
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!showVideo}
                    className={`card-modal-tab ${!showVideo ? "is-active" : ""}`}
                    onClick={() => setMediaTab("image")}
                  >
                    Imagen
                  </button>
                </div>
              )}

              {showVideo && youtubeId ? (
                <div
                  className={`card-modal-video-frame ${
                    isShorts ? "is-shorts" : "is-landscape"
                  }`}
                >
                  <iframe
                    src={`https://www.youtube.com/embed/${youtubeId}?rel=0&playsinline=1`}
                    title={card.name}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="card-modal-iframe"
                  />
                </div>
              ) : showVideo && directVideoUrl ? (
                <video
                  src={directVideoUrl}
                  controls
                  playsInline
                  className="card-modal-native-video"
                />
              ) : hasStaticImage ? (
                <div className="card-modal-image-frame">
                  <Image
                    src={card.image_url}
                    alt={card.name}
                    width={1200}
                    height={1200}
                    unoptimized
                    style={{ width: "auto", height: "auto" }}
                    className="card-modal-image"
                    onError={() => setFailedImageUrl(card.image_url)}
                  />
                </div>
              ) : (
                <div className="card-modal-fallback">
                  <Image
                    src="/assets/question-lg.svg"
                    alt=""
                    width={72}
                    height={72}
                    className="h-16 w-16 opacity-70"
                  />
                  <span>Contenido multimedia no disponible</span>
                </div>
              )}
            </div>

            <div className="card-modal-info">
              <p className="eyebrow">
                {card.franchise}
                {card.rarity ? ` · ${card.rarity}` : ""}
              </p>
              <h2 id="card-modal-title" className="card-modal-title">
                {card.name}
              </h2>

              <dl className="card-modal-meta">
                <div>
                  <dt>Código</dt>
                  <dd>{card.card_code}</dd>
                </div>
                <div>
                  <dt>En tu colección</dt>
                  <dd>{ownedQuantity} {ownedQuantity === 1 ? "copia" : "copias"}</dd>
                </div>
              </dl>

              {youtubeSourceUrl && (
                <a
                  href={youtubeSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="button-secondary card-modal-external"
                >
                  Abrir en YouTube ↗
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="card-modal-locked">
            <div className="card-modal-fallback">
              <Image
                src="/assets/question-lg.svg"
                alt=""
                width={84}
                height={84}
                className="h-20 w-20 opacity-75"
              />
              <span>Sobre cerrado</span>
            </div>
            <p className="eyebrow">{card.card_code}</p>
            <h2 id="card-modal-title" className="card-modal-title">
              Carta aún no descubierta
            </h2>
            <p className="card-modal-locked-copy">
              Canjea el código del sobre al que pertenece esta carta para verla completa.
            </p>
            <div className="card-modal-locked-actions">
              <Link href="/redeem" className="button-primary">
                Canjear sobre
              </Link>
              <button
                type="button"
                onClick={() => onCloseRef.current()}
                className="button-secondary"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
