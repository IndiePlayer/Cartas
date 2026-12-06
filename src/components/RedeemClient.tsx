"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Card } from "@/types/database";
import { CardSlot } from "@/components/CardSlot";

interface RedeemClientProps {
  isAuthenticated: boolean;
}

const INITIAL_SLOTS = Array.from({ length: 10 }, (_, idx) => ({
  id: `empty-${idx + 1}`,
  number: idx % 4 === 0 ? "#123-NC" : "",
}));

export function RedeemClient({ isAuthenticated }: RedeemClientProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "idle" | "success" | "error";
    text: string;
  }>({ type: "idle", text: "" });
  const [obtainedCards, setObtainedCards] = useState<Card[]>([]);

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;

    if (!isAuthenticated) {
      setStatus({
        type: "error",
        text: "Debes iniciar sesión para canjear un código.",
      });
      return;
    }

    setLoading(true);
    setStatus({ type: "idle", text: "" });

    const supabase = createClient();
    const { data, error } = await supabase.rpc("redeem_pack_code", {
      p_code: code.trim(),
    });

    if (error) {
      setStatus({ type: "error", text: error.message });
      setLoading(false);
      return;
    }

    const cards = (data as Card[] | null) ?? [];
    setObtainedCards(cards);
    setStatus({
      type: "success",
      text: "[Codigo reclamado con exito]",
    });
    setCode("");
    setLoading(false);
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-12">
      {/* Sección superior: Ingresar código + Visualización de apertura */}
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <form onSubmit={handleRedeem} className="flex flex-col gap-5">
            <label
              htmlFor="redeem-code"
              className="text-3xl font-medium tracking-[-0.02em] text-white md:text-[36px]"
            >
              Ingresar Codigo:
            </label>

            <input
              id="redeem-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ej. TCG-2026-PACK"
              className="h-16 w-full rounded-[8px] bg-[#d9d9d9] px-5 text-2xl font-medium text-black placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#f8a014]"
            />

            <button
              type="submit"
              disabled={loading}
              className="h-16 w-full rounded-[8px] bg-[#f8a014] px-6 text-2xl font-medium tracking-[-0.02em] text-black transition hover:bg-[#e5920e] disabled:opacity-60 md:text-[32px]"
            >
              {loading ? "Canjeando..." : "Canjear Codigo"}
            </button>
          </form>

          {status.type !== "idle" && (
            <p
              className={`text-2xl font-medium tracking-[-0.02em] ${
                status.type === "success" ? "text-white" : "text-red-400"
              }`}
            >
              {status.text}
            </p>
          )}

          {!isAuthenticated && (
            <p className="text-sm text-zinc-300">
              ¿Aún no inicias sesión?{" "}
              <Link href="/login" className="text-[#f8a014] underline">
                Inicia sesión aquí
              </Link>{" "}
              para guardar las cartas en tu cuenta.
            </p>
          )}

          <hr className="mt-2 w-full border-t-2 border-white" />
        </div>

        {/* Visualización de Apertura */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          <h2 className="text-3xl font-medium tracking-[-0.02em] text-white md:text-[36px]">
            Visualizacion de Apertura
          </h2>

          <div className="flex min-h-[280px] w-full flex-col items-center justify-center bg-[#d9d9d9] p-6 text-center text-black">
            {loading ? (
              <div className="flex flex-col items-center gap-3">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-black border-t-transparent" />
                <p className="text-xl font-semibold">Abriendo sobre...</p>
              </div>
            ) : obtainedCards.length > 0 ? (
              <div className="flex flex-col items-center gap-2">
                <p className="text-2xl font-bold">
                  ¡Sobre abierto con éxito!
                </p>
                <p className="text-lg font-medium text-zinc-700">
                  Obtuviste {obtainedCards.length} cartas nuevas para tu colección.
                </p>
              </div>
            ) : (
              <p className="text-lg font-medium text-zinc-600">
                Ingresa un código válido para visualizar la apertura del sobre.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Sección inferior: Cartas Obtenidas */}
      <section className="mt-10">
        <h2 className="text-3xl font-medium tracking-[-0.02em] text-white md:text-[34px]">
          Cartas Obtenidas
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {obtainedCards.length > 0
            ? obtainedCards.map((card, index) => (
                <CardSlot
                  key={`${card.id}-${index}`}
                  codeLabel={card.number}
                  name={card.name}
                  imageUrl={card.image_url}
                  ownedQuantity={1}
                />
              ))
            : INITIAL_SLOTS.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-col items-center gap-4 text-center"
                >
                  <div className="aspect-[337/472] w-full bg-[#d9d9d9]" />
                  {slot.number && (
                    <span className="text-2xl font-bold tracking-[-0.02em] text-white md:text-[28px]">
                      {slot.number}
                    </span>
                  )}
                </div>
              ))}
        </div>
      </section>
    </main>
  );
}
