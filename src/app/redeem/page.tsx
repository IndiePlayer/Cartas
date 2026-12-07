import { Suspense } from "react";
import { connection } from "next/server";
import { Navbar } from "@/components/Navbar";
import { RedeemClient } from "@/components/RedeemClient";
import { createClient } from "@/lib/supabase/server";

async function RedeemContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <RedeemClient isAuthenticated={Boolean(user)} />;
}

export default function RedeemPage() {
  return (
    <div className="app-shell flex min-h-screen flex-col">
      <Navbar variant="red" />
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-12 text-zinc-400 md:px-12">
            Cargando canje de códigos...
          </div>
        }
      >
        <RedeemContent />
      </Suspense>
    </div>
  );
}
