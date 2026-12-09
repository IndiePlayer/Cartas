import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { FinaleCanvas } from "@/components/FinaleCanvas";
import { FINAL_COLLECTION_MESSAGE } from "@/config/finale";
import { createClient } from "@/lib/supabase/server";

async function FinalContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/final");

  const [{ data: cards, error: cardsError }, { data: userCards, error: userCardsError }] =
    await Promise.all([
      supabase.from("cards").select("id"),
      supabase.from("user_cards").select("card_id").eq("user_id", user.id),
    ]);

  if (cardsError) throw new Error(`No se pudo comprobar el catálogo: ${cardsError.message}`);
  if (userCardsError) throw new Error(`No se pudo comprobar tu colección: ${userCardsError.message}`);

  const ownedIds = new Set((userCards ?? []).map((card) => card.card_id));
  const collectionComplete =
    Boolean(cards?.length) && cards?.every((card) => ownedIds.has(card.id));

  return collectionComplete ? (
    <main className="finale-page">
      <FinaleCanvas />
      <section className="finale-message">
        <p className="eyebrow">Colección completada</p>
        <h2>Espero te guste mucho la sorpresa que te preparé, te amo muchisimo y
          espero que hayas disfrutado coleccionar las cartas tanto como yo
          disfrute haciendo la pagina, te amo muchisimo mi amor y recuerda que
          siempre estare para ti.</h2> 
          <br></br>
        <p>
          <a
            href="https://youtube.com/playlist?list=PLZGolex_1lnw&si=W4mEwT7wohQb7tKi"
            target="_blank"
            rel="noopener noreferrer"
          >
            Aquí
          </a>{" "}
          están todos los videos de las cartas de FNAF, para que puedas verlos.
        </p>
        <br></br>
        
        <Link href="/" className="button-secondary">
          Volver a mi colección
        </Link>
      </section>
    </main>
  ) : (
    <main className="page-container flex flex-1 items-center justify-center">
      <section className="locked-finale">
        <p className="eyebrow">Una sorpresa te espera</p>
        <h1>Completa tu colección para descubrirla.</h1>
        <p>
          Desbloquea todas las cartas con los códigos de sus sobres y vuelve a
          esta página.
        </p>
        <Link href="/" className="button-primary">Ir a mi colección</Link>
      </section>
    </main>
  );
}

export default function FinalPage() {
  return (
    <div className="app-shell flex min-h-screen flex-col">
      <Navbar variant="red" />
      <Suspense
        fallback={
          <div className="page-container flex-1 text-zinc-400">
            Preparando tu sorpresa...
          </div>
        }
      >
        <FinalContent />
      </Suspense>
    </div>
  );
}
