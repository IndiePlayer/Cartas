import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Navbar } from "@/components/Navbar";
import { ProfileClient } from "@/components/ProfileClient";
import { createClient } from "@/lib/supabase/server";
import type { Card, Profile } from "@/types/database";

async function ProfileContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/profile");
  }

  const [
    { data: profileData, error: profileError },
    { data: cardsData, error: cardsError },
    { data: userCards, error: userCardsError },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("cards").select("*").order("card_code", { ascending: true }),
    supabase.from("user_cards").select("card_id").eq("user_id", user.id),
  ]);

  if (profileError) throw new Error(`No se pudo cargar el perfil: ${profileError.message}`);
  if (cardsError) throw new Error(`No se pudo cargar el catálogo: ${cardsError.message}`);
  if (userCardsError) throw new Error(`No se pudo cargar tu colección: ${userCardsError.message}`);

  const ownedCardIds = [...new Set((userCards ?? []).map((card) => card.card_id))];

  return (
    <ProfileClient
      userId={user.id}
      initialEmail={user.email ?? ""}
      initialProfile={(profileData as Profile | null) ?? null}
      catalogCards={(cardsData as Card[] | null) ?? []}
      ownedCardIds={ownedCardIds}
    />
  );
}

export default function ProfilePage() {
  return (
    <div className="app-shell flex min-h-screen flex-col">
      <Navbar variant="red" />
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-12 text-zinc-200 md:px-12">
            Cargando perfil...
          </div>
        }
      >
        <ProfileContent />
      </Suspense>
    </div>
  );
}
