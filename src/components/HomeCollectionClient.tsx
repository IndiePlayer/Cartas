"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Card } from "@/types/database";
import { CardSlot } from "@/components/CardSlot";

interface HomeCollectionClientProps {
  initialCards: Card[];
  initialOwnedMap: Record<string, number>;
  isAuthenticated: boolean;
}

export function HomeCollectionClient({
  initialCards,
  initialOwnedMap,
  isAuthenticated,
}: HomeCollectionClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [ownershipFilter, setOwnershipFilter] = useState<
    "all" | "owned" | "missing"
  >("all");
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  const ownedUniqueCount = useMemo(
    () => initialCards.filter((card) => (initialOwnedMap[card.id] ?? 0) > 0).length,
    [initialCards, initialOwnedMap]
  );
  const totalCount = initialCards.length;
  const progressPercent = totalCount
    ? Math.round((ownedUniqueCount / totalCount) * 100)
    : 0;
  const collectionComplete = totalCount > 0 && ownedUniqueCount === totalCount;

  const filteredCards = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return initialCards.filter((card) => {
      const quantity = initialOwnedMap[card.id] ?? 0;
      if (ownershipFilter === "owned" && quantity === 0) return false;
      if (ownershipFilter === "missing" && quantity > 0) return false;
      if (!query) return true;

      return (
        card.name.toLowerCase().includes(query) ||
        card.card_code.toLowerCase().includes(query) ||
        card.franchise.toLowerCase().includes(query) ||
        (card.rarity?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [initialCards, initialOwnedMap, ownershipFilter, searchQuery]);

  const activeCard =
    filteredCards.find((card) => card.id === selectedCardId) ?? null;
  const activeCardIsOwned = Boolean(
    activeCard && (initialOwnedMap[activeCard.id] ?? 0) > 0
  );

  return (
    <main className="page-container flex-1">
      <section className="collection-hero">
        <div>
          <p className="eyebrow">Tu aventura empieza aquí</p>
          <h1 className="page-title">Colección de cartas</h1>
          <p className="page-subtitle">
            Canjea el código de cada sobre para descubrir las cartas que guarda.
          </p>
        </div>
        <Link href="/redeem" className="button-primary">
          <span aria-hidden="true">＋</span> Canjear sobre
        </Link>
      </section>

      <section className="collection-dashboard" aria-label="Progreso y filtros">
        <div className="progress-card">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Progreso de colección</p>
              <p className="progress-count">
                {ownedUniqueCount}
                <span> / {totalCount}</span>
              </p>
            </div>
            <span className="progress-percent">{progressPercent}%</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Progreso de colección"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="progress-caption">
            {collectionComplete
              ? "Colección completada. Ya puedes ver tu sorpresa."
              : `${Math.max(0, totalCount - ownedUniqueCount)} cartas por descubrir`}
          </p>
        </div>

        <div className="filter-card">
          <label className="field-label" htmlFor="search-cards">
            Buscar en la colección
          </label>
          <input
            id="search-cards"
            type="search"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setSelectedCardId(null);
            }}
            placeholder="Nombre, código, franquicia o rareza"
            className="field-input"
          />
        </div>

        <div className="filter-card">
          <label className="field-label" htmlFor="filter-select">
            Mostrar
          </label>
          <select
            id="filter-select"
            value={ownershipFilter}
            onChange={(event) => {
              setOwnershipFilter(
                event.target.value as "all" | "owned" | "missing"
              );
              setSelectedCardId(null);
            }}
            className="field-input"
          >
            <option value="all">Todas las cartas</option>
            <option value="owned">Descubiertas</option>
            <option value="missing">Por descubrir</option>
          </select>
        </div>
      </section>

      {!isAuthenticated && (
        <p className="notice-banner">
          <span>Inicia sesión</span> para canjear sobres y guardar tu progreso.{" "}
          <Link href="/login">Acceder a mi cuenta →</Link>
        </p>
      )}

      {collectionComplete && (
        <section className="complete-banner">
          <div>
            <p className="eyebrow">¡Lo conseguiste!</p>
            <h2>Has reunido todas las cartas.</h2>
          </div>
          <Link href="/final" className="button-primary">
            Ver sorpresa final <span aria-hidden="true">→</span>
          </Link>
        </section>
      )}

      {activeCard && (
        <section className="selected-card-panel">
          <div>
            <p className="eyebrow">Carta seleccionada</p>
            {activeCardIsOwned ? (
              <>
                <h2>{activeCard.name}</h2>
                <p>
                  {activeCard.card_code} <span aria-hidden="true">·</span>{" "}
                  {activeCard.franchise}
                  {activeCard.rarity && (
                    <> <span aria-hidden="true">·</span> {activeCard.rarity}</>
                  )}
                </p>
              </>
            ) : (
              <>
                <h2>Aún no descubierta</h2>
                <p>Canjea el código del sobre al que pertenece esta carta.</p>
              </>
            )}
          </div>
        </section>
      )}

      <p className="catalog-results-meta" aria-live="polite">
        Mostrando {filteredCards.length} de {initialCards.length} cartas
      </p>
      <section className="card-grid" aria-label="Cartas de la colección">
        {filteredCards.length > 0 ? (
          filteredCards.map((card, index) => (
            <CardSlot
              key={card.id}
              codeLabel={card.card_code}
              name={card.name}
              franchise={card.franchise}
              imageUrl={card.image_url}
              rarity={card.rarity}
              ownedQuantity={initialOwnedMap[card.id] ?? 0}
              highlighted={selectedCardId === card.id}
              eagerlyLoadImage={index === 0}
              onClick={() => setSelectedCardId(card.id)}
            />
          ))
        ) : (
          <div className="empty-state">
            {initialCards.length === 0
              ? "Aún no hay cartas cargadas en el catálogo."
              : "No se encontraron cartas con estos filtros."}
          </div>
        )}
      </section>
    </main>
  );
}
