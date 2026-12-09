"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Card } from "@/types/database";
import { CardDetailModal } from "@/components/CardDetailModal";
import { CardSlot } from "@/components/CardSlot";

interface RedeemClientProps {
  isAuthenticated: boolean;
}

export function RedeemClient({ isAuthenticated }: RedeemClientProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [obtainedCards, setObtainedCards] = useState<Card[]>([]);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  async function handleRedeem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedCode = code.trim();
    if (!submittedCode) return;

    if (!isAuthenticated) {
      setStatus({
        type: "error",
        text: "Debes iniciar sesión para canjear un código.",
      });
      return;
    }

    setLoading(true);
    setStatus(null);
    setObtainedCards([]);
    setSelectedCard(null);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("redeem_pack_code", {
      p_code: submittedCode,
    });

    if (error) {
      const missingFunction =
        error.code === "PGRST202" || /schema cache/i.test(error.message);
      setStatus({
        type: "error",
        text: missingFunction
          ? "Supabase aún no encuentra la función de canje. Ejecuta migration_collection_experience.sql en el SQL Editor y recarga el schema cache."
          : error.message,
      });
      setLoading(false);
      return;
    }

    const cards = (data as Card[] | null) ?? [];
    setObtainedCards(cards);
    setStatus({
      type: "success",
      text: `¡Sobre abierto! Descubriste ${cards.length} ${
        cards.length === 1 ? "carta" : "cartas"
      }.`,
    });
    setCode("");
    setLoading(false);
  }

  return (
    <main className="page-container flex-1">
      <section className="collection-hero">
        <div>
          <p className="eyebrow">Descubre lo que hay dentro</p>
          <h1 className="page-title">Abrir un sobre</h1>
          <p className="page-subtitle">
            Cada código desbloquea únicamente las cartas de su propio sobre.
          </p>
        </div>
        <Link href="/" className="button-secondary">
          ← Volver a la colección
        </Link>
      </section>

      <section className="redeem-layout">
        <div className="redeem-card">
          <div className="redeem-icon" aria-hidden="true">✦</div>
          <h2>¿Tienes un código?</h2>
          <p>
            Escríbelo tal como aparece en el sobre. Las cartas se añadirán a tu
            colección cuando el código sea válido.
          </p>
          <form onSubmit={handleRedeem} className="redeem-form">
            <label htmlFor="redeem-code" className="field-label">
              Código del sobre
            </label>
            <input
              id="redeem-code"
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="Ej. TCG-2026-PACK"
              autoComplete="off"
              required
              className="field-input code-input"
            />
            <button
              type="submit"
              disabled={loading || !code.trim()}
              className="button-primary w-full"
            >
              {loading ? "Abriendo sobre..." : "Canjear código"}
            </button>
          </form>

          {status && (
            <p
              role="status"
              className={`status-message ${
                status.type === "success" ? "status-success" : "status-error"
              }`}
            >
              {status.text}
            </p>
          )}

          {!isAuthenticated && (
            <p className="notice-banner mt-5">
              <Link href="/login">Inicia sesión</Link> para guardar las cartas
              desbloqueadas.
            </p>
          )}
        </div>

        <aside className="redeem-aside">
          <p className="eyebrow">Cómo funciona</p>
          <ol className="redeem-steps">
            <li><span>01</span> Introduce el código impreso en el sobre.</li>
            <li><span>02</span> El código puede usarlo cada usuario una vez.</li>
            <li><span>03</span> Se revelan solo las cartas de ese sobre.</li>
          </ol>
        </aside>
      </section>

      {obtainedCards.length > 0 && (
        <section className="obtained-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Nueva apertura</p>
              <h2>Cartas descubiertas</h2>
            </div>
            <span className="result-count">{obtainedCards.length} nuevas</span>
          </div>
          <div className="card-grid">
            {obtainedCards.map((card, index) => (
              <CardSlot
                key={`${card.id}-${index}`}
                codeLabel={card.card_code}
                name={card.name}
                franchise={card.franchise}
                imageUrl={card.image_url}
                rarity={card.rarity}
                ownedQuantity={1}
                highlighted={selectedCard?.id === card.id}
                eagerlyLoadImage={index < 4}
                revealed
                onClick={() => setSelectedCard(card)}
              />
            ))}
          </div>
        </section>
      )}
      <CardDetailModal
        key={selectedCard?.id ?? "closed"}
        card={selectedCard}
        isOwned={Boolean(selectedCard)}
        ownedQuantity={
          selectedCard
            ? obtainedCards.filter((item) => item.id === selectedCard.id).length
            : 0
        }
        onClose={() => setSelectedCard(null)}
      />
    </main>
  );
}
