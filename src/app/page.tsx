import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { HomeCollectionClient } from "@/components/HomeCollectionClient";
import { createClient } from "@/lib/supabase/server";
import type { Card, CardSet } from "@/types/database";

async function HomeContent() {
  const supabase = await createClient();

  const [{ data: cardsData }, { data: setsData }, { data: authData }] =
    await Promise.all([
      supabase.from("cards").select("*").order("number", { ascending: true }),
      supabase.from("sets").select("*").order("release_date", { ascending: false }),
      supabase.auth.getUser(),
    ]);

  const user = authData.user;
  const ownedMap: Record<string, number> = {};

  if (user) {
    const { data: collectionRows } = await supabase
      .from("user_collections")
      .select("card_id, quantity")
      .eq("user_id", user.id);

    if (collectionRows) {
      for (const row of collectionRows) {
        ownedMap[row.card_id] = (ownedMap[row.card_id] ?? 0) + row.quantity;
      }
    }
  }

  return (
    <HomeCollectionClient
      initialCards={(cardsData as Card[] | null) ?? []}
      sets={(setsData as CardSet[] | null) ?? []}
      initialOwnedMap={ownedMap}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#1c1b1b]">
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
