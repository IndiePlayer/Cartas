import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ProfileClient } from "@/components/ProfileClient";
import { createClient } from "@/lib/supabase/server";
import type { Card, Profile } from "@/types/database";

async function ProfileContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/profile");
  }

  const [{ data: profileData }, { data: cardsData }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("cards").select("*").order("number", { ascending: true }),
  ]);

  return (
    <ProfileClient
      userId={user.id}
      initialEmail={user.email ?? ""}
      initialProfile={(profileData as Profile | null) ?? null}
      catalogCards={(cardsData as Card[] | null) ?? []}
    />
  );
}

export default function ProfilePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#4a4a4b]">
      <Navbar variant="yellow" />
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
