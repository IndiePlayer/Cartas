import { Suspense } from "react";
import { connection } from "next/server";
import { Navbar } from "@/components/Navbar";
import { HomeCollectionClient } from "@/components/HomeCollectionClient";
import { createClient } from "@/lib/supabase/server";
import type { Card } from "@/types/database";

async function HomeContent() {
  await connection();
  const supabase = await createClient();

  const [{ data: cardsData, error: cardsError }, { data: authData }] =
    await Promise.all([
      supabase.from("cards").select("*").order("card_code", { ascending: true }),
      supabase.auth.getUser(),
    ]);

  if (cardsError) throw new Error(`No se pudo cargar el catálogo: ${cardsError.message}`);

  const user = authData.user;
  const ownedMap: Record<string, number> = {};

  if (user) {
    const { data: collectionRows, error: collectionError } = await supabase
      .from("user_cards")
      .select("card_id, quantity")
      .eq("user_id", user.id);

    if (collectionError) {
      throw new Error(`No se pudo cargar tu colección: ${collectionError.message}`);
    }

    for (const row of collectionRows ?? []) {
      ownedMap[row.card_id] = (ownedMap[row.card_id] ?? 0) + row.quantity;
    }
  }

  return (
    <HomeCollectionClient
      initialCards={(cardsData as Card[] | null) ?? []}
      initialOwnedMap={ownedMap}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function HomePage() {
  return (
    <div className="app-shell flex min-h-screen flex-col">
      <Navbar variant="red" />
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-12 text-zinc-400 md:px-10">
            Cargando colección...
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </div>
  );
}
