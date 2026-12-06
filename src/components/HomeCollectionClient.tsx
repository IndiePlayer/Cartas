"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Card, CardSet } from "@/types/database";
import { CardSlot } from "@/components/CardSlot";
import { createClient } from "@/lib/supabase/client";

interface HomeCollectionClientProps {
  initialCards: Card[];
  sets: CardSet[];
  initialOwnedMap: Record<string, number>;
  isAuthenticated: boolean;
}

const PLACEHOLDER_CARDS: Array<{ id: string; number: string }> = Array.from(
  { length: 12 },
  (_, index) => ({
    id: `placeholder-${index + 1}`,
    number: "#123-NC",
  })
);

export function HomeCollectionClient({
  initialCards,
  sets,
  initialOwnedMap,
  isAuthenticated,
}: HomeCollectionClientProps) {
  const [ownedMap, setOwnedMap] =
    useState<Record<string, number>>(initialOwnedMap);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSet, setSelectedSet] = useState("all");
  const [ownershipFilter, setOwnershipFilter] = useState<
    "all" | "owned" | "missing"
  >("all");
  const [selectedCardId, setSelectedCardId] = useState<string | null>(
    initialCards[0]?.id ?? PLACEHOLDER_CARDS[0].id
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const hasCatalog = initialCards.length > 0;
  const totalCount = hasCatalog ? initialCards.length : 210;

  const ownedUniqueCount = useMemo(() => {
    return Object.values(ownedMap).filter((qty) => qty > 0).length;
  }, [ownedMap]);

  const progressPercent =
    totalCount > 0
      ? Math.min(100, Math.round((ownedUniqueCount / totalCount) * 100))
      : 0;

  const filteredCards = useMemo(() => {
    if (!hasCatalog) return [];
    const q = searchQuery.trim().toLowerCase();

    return initialCards.filter((card) => {
      if (selectedSet !== "all" && card.set_id !== selectedSet) return false;
      const qty = ownedMap[card.id] ?? 0;
      if (ownershipFilter === "owned" && qty === 0) return false;
      if (ownershipFilter === "missing" && qty > 0) return false;
      if (!q) return true;
      return (
        card.name.toLowerCase().includes(q) ||
        card.number.toLowerCase().includes(q) ||
        (card.rarity?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    hasCatalog,
    initialCards,
    searchQuery,
    selectedSet,
    ownershipFilter,
    ownedMap,
  ]);

  const activeCard = useMemo(() => {
    if (!hasCatalog || !selectedCardId) return null;
    return initialCards.find((c) => c.id === selectedCardId) ?? null;
  }, [hasCatalog, initialCards, selectedCardId]);

  async function handleQuantityChange(card: Card, delta: number) {
    if (!isAuthenticated) {
      setFeedback("Inicia sesión en User para guardar cartas en tu colección.");
      return;
    }

    const currentQty = ownedMap[card.id] ?? 0;
    const nextQty = Math.max(0, currentQty + delta);
    setUpdatingId(card.id);
    setFeedback(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setUpdatingId(null);
      setFeedback("Tu sesión expiró. Inicia sesión nuevamente.");
      return;
    }

    if (nextQty === 0) {
      const { error } = await supabase
        .from("user_collections")
        .delete()
        .eq("user_id", user.id)
        .eq("card_id", card.id)
        .eq("condition", "NM")
        .eq("variant", "normal");

      if (error) {
        setFeedback("Error al actualizar colección: " + error.message);
      } else {
        setOwnedMap((prev) => {
          const copy = { ...prev };
          delete copy[card.id];
          return copy;
        });
      }
    } else {
      const { error } = await supabase.from("user_collections").upsert(
        {
          user_id: user.id,
          card_id: card.id,
          quantity: nextQty,
          condition: "NM",
          variant: "normal",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,card_id,condition,variant" }
      );

      if (error) {
        setFeedback("Error al actualizar colección: " + error.message);
      } else {
        setOwnedMap((prev) => ({ ...prev, [card.id]: nextQty }));
      }
    }

    setUpdatingId(null);
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-8 md:px-10">
      {/* Barra superior de progreso, filtros, búsqueda y botón de código */}
      <section className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
        {/* Progreso de colección */}
        <div className="flex flex-col gap-2 lg:col-span-3">
          <span className="text-2xl font-bold tracking-[-0.02em] text-white md:text-[28px]">
            Colección: {ownedUniqueCount}/{totalCount}
          </span>
          <div className="h-10 w-full overflow-hidden rounded-full border border-white p-1">
            <div
              className="h-full rounded-full bg-[#f4b743] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Filtros */}
        <div className="flex flex-col gap-2 lg:col-span-3">
          <label
            htmlFor="filter-select"
            className="text-2xl font-bold tracking-[-0.02em] text-white md:text-[28px]"
          >
            Filtros
          </label>
          <div className="flex gap-2">
            <select
              id="filter-select"
              value={ownershipFilter}
              onChange={(e) =>
                setOwnershipFilter(
                  e.target.value as "all" | "owned" | "missing"
                )
              }
              className="h-10 w-full rounded-[24px] bg-[#d9d9d9] px-4 text-sm font-medium text-black focus:outline-none focus:ring-2 focus:ring-[#f4b743]"
            >
              <option value="all">Todas las cartas</option>
              <option value="owned">En mi colección</option>
              <option value="missing">Faltantes</option>
            </select>

            {sets.length > 0 && (
              <select
                aria-label="Filtrar por set"
                value={selectedSet}
                onChange={(e) => setSelectedSet(e.target.value)}
                className="h-10 w-full rounded-[24px] bg-[#d9d9d9] px-4 text-sm font-medium text-black focus:outline-none focus:ring-2 focus:ring-[#f4b743]"
              >
                <option value="all">Todos los sets</option>
                {sets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Buscar */}
        <div className="flex flex-col gap-2 lg:col-span-4">
          <label
            htmlFor="search-cards"
            className="text-2xl font-bold tracking-[-0.02em] text-white md:text-[28px]"
          >
            Buscar
          </label>
          <input
            id="search-cards"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Nombre, número (#123-NC) o rareza..."
            className="h-10 w-full rounded-[24px] bg-[#d9d9d9] px-5 text-base font-medium text-black placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#f4b743]"
          />
        </div>

        {/* CTA Ingresar Codigo */}
        <div className="flex lg:col-span-2 lg:justify-end">
          <Link
            href="/redeem"
            className="flex h-12 w-full items-center justify-center rounded-[24px] bg-[#f4b743] px-5 text-lg font-semibold tracking-[-0.02em] text-black transition-transform hover:scale-[1.02] active:scale-[0.99] lg:w-auto"
          >
            Ingresar Codigo
          </Link>
        </div>
      </section>

      {feedback && (
        <div className="mt-6 rounded-lg border border-[#f4b743]/50 bg-[#f4b743]/10 px-4 py-3 text-sm text-[#f4b743]">
          {feedback}
        </div>
      )}

      {/* Panel de detalle rápido de carta seleccionada cuando hay catálogo real */}
      {activeCard && (
        <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-700 bg-zinc-900/70 px-6 py-4">
          <div>
            <p className="text-sm font-medium text-zinc-400">
              {activeCard.number} {activeCard.rarity ? `• ${activeCard.rarity}` : ""}
            </p>
            <h2 className="text-xl font-bold text-white">{activeCard.name}</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-zinc-300">
              En colección: <strong>{ownedMap[activeCard.id] ?? 0}</strong>
            </span>
            <button
              type="button"
              disabled={updatingId === activeCard.id}
              onClick={() => handleQuantityChange(activeCard, -1)}
              className="h-9 w-9 rounded-lg bg-zinc-700 text-lg font-bold text-white hover:bg-zinc-600 disabled:opacity-50"
            >
              -
            </button>
            <button
              type="button"
              disabled={updatingId === activeCard.id}
              onClick={() => handleQuantityChange(activeCard, 1)}
              className="h-9 w-9 rounded-lg bg-[#f4b743] text-lg font-bold text-black hover:bg-[#e5a832] disabled:opacity-50"
            >
              +
            </button>
          </div>
        </section>
      )}

      {/* Grilla de cartas */}
      <section className="mt-12 grid grid-cols-1 gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        {hasCatalog ? (
          filteredCards.length > 0 ? (
            filteredCards.map((card) => {
              const qty = ownedMap[card.id] ?? 0;
              return (
                <CardSlot
                  key={card.id}
                  codeLabel={card.number}
                  name={card.name}
                  imageUrl={card.image_url}
                  ownedQuantity={qty}
                  highlighted={selectedCardId === card.id}
                  onClick={() => setSelectedCardId(card.id)}
                />
              );
            })
          ) : (
            <div className="col-span-full py-16 text-center text-zinc-400">
              No se encontraron cartas con los filtros actuales.
            </div>
          )
        ) : (
          PLACEHOLDER_CARDS.map((item) => (
            <CardSlot
              key={item.id}
              codeLabel={item.number}
              highlighted={selectedCardId === item.id}
              onClick={() => setSelectedCardId(item.id)}
            />
          ))
        )}
      </section>
    </main>
  );
}
