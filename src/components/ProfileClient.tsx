"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Card, Profile } from "@/types/database";

interface ProfileClientProps {
  userId: string;
  initialEmail: string;
  initialProfile: Profile | null;
  catalogCards: Card[];
}

export function ProfileClient({
  userId,
  initialEmail,
  initialProfile,
  catalogCards,
}: ProfileClientProps) {
  const router = useRouter();
  const [username, setUsername] = useState(initialProfile?.username ?? "");
  const [email, setEmail] = useState(initialEmail);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [bio, setBio] = useState(initialProfile?.bio ?? "");
  const [favoriteCardId, setFavoriteCardId] = useState(
    initialProfile?.favorite_card_id ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const favoriteCard =
    catalogCards.find((c) => c.id === favoriteCardId) ?? null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    const supabase = createClient();

    const { error: profileError } = await supabase.from("profiles").upsert({
      id: userId,
      username: username.trim() || null,
      bio: bio.trim() || null,
      favorite_card_id: favoriteCardId || null,
      updated_at: new Date().toISOString(),
    });

    if (profileError) {
      setSaving(false);
      setStatusMessage({
        type: "error",
        text: "Error al guardar perfil: " + profileError.message,
      });
      return;
    }

    if (email.trim() && email.trim() !== initialEmail) {
      const { error: emailError } = await supabase.auth.updateUser({
        email: email.trim(),
      });
      if (emailError) {
        setSaving(false);
        setStatusMessage({
          type: "error",
          text: "Perfil guardado, pero falló el cambio de correo: " + emailError.message,
        });
        return;
      }
    }

    if (newPassword.trim()) {
      if (newPassword.trim().length < 6) {
        setSaving(false);
        setStatusMessage({
          type: "error",
          text: "La nueva contraseña debe tener al menos 6 caracteres.",
        });
        return;
      }
      const { error: passError } = await supabase.auth.updateUser({
        password: newPassword.trim(),
      });
      if (passError) {
        setSaving(false);
        setStatusMessage({
          type: "error",
          text: "Perfil guardado, pero falló el cambio de contraseña: " + passError.message,
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
    }

    setSaving(false);
    setStatusMessage({
      type: "success",
      text: "Cambios guardados correctamente.",
    });
    router.refresh();
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-12">
      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 gap-10 lg:grid-cols-12"
      >
        {/* Columna izquierda: Avatar, Guardar Cambios y Carta Favorita */}
        <section className="flex flex-col items-center gap-6 lg:col-span-5">
          <h1 className="text-center text-3xl font-medium tracking-[-0.02em] text-white md:text-[36px]">
            Foto de Perfil / Avatar
          </h1>

          <div className="relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-full">
            {initialProfile?.avatar_url ? (
              <Image
                src={initialProfile.avatar_url}
                alt="Avatar"
                fill
                className="object-cover"
              />
            ) : (
              <Image
                src="/assets/avatar-upload.svg"
                alt="Subir foto de perfil"
                width={256}
                height={256}
                className="h-full w-full object-contain"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full max-w-[340px] rounded-[7px] bg-[#d9d9d9] px-6 py-3 text-2xl font-medium tracking-[-0.02em] text-black transition hover:bg-white disabled:opacity-60 md:text-[30px]"
          >
            {saving ? "Guardando..." : "Guardar Cambios"}
          </button>

          {statusMessage && (
            <p
              className={`w-full max-w-[340px] rounded-md px-4 py-2 text-center text-sm font-medium ${
                statusMessage.type === "success"
                  ? "bg-emerald-950/80 text-emerald-200 border border-emerald-500/40"
                  : "bg-red-950/80 text-red-200 border border-red-500/40"
              }`}
            >
              {statusMessage.text}
            </p>
          )}

          <hr className="my-2 w-full max-w-[420px] border-t-2 border-white" />

          <h2 className="text-center text-3xl font-medium tracking-[-0.02em] text-white md:text-[36px]">
            Carta Favorita
          </h2>

          <div className="relative flex aspect-[337/472] w-full max-w-[280px] items-center justify-center overflow-hidden bg-[#d9d9d9]">
            {favoriteCard?.image_url ? (
              <Image
                src={favoriteCard.image_url}
                alt={favoriteCard.name}
                fill
                className="object-cover"
              />
            ) : (
              <span className="px-4 text-center text-lg font-medium text-zinc-700">
                {favoriteCard
                  ? `${favoriteCard.number} - ${favoriteCard.name}`
                  : "Sin carta favorita"}
              </span>
            )}
          </div>

          {catalogCards.length > 0 && (
            <select
              aria-label="Seleccionar carta favorita"
              value={favoriteCardId}
              onChange={(e) => setFavoriteCardId(e.target.value)}
              className="h-11 w-full max-w-[280px] rounded-[5px] border-2 border-black bg-[#d9d9d9] px-3 text-sm font-medium text-black"
            >
              <option value="">-- Elegir carta favorita --</option>
              {catalogCards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.number} - {card.name}
                </option>
              ))}
            </select>
          )}
        </section>

        {/* Columna derecha: Formulario de datos */}
        <section className="flex flex-col gap-6 lg:col-span-7 lg:border-l-2 lg:border-white lg:pl-12">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="username"
              className="text-2xl font-medium tracking-[-0.02em] text-white md:text-[32px]"
            >
              Nombre de usuario:
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-14 w-full rounded-[5px] border-[5px] border-black bg-[#d9d9d9] px-4 text-xl font-medium text-black focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="email"
              className="text-2xl font-medium tracking-[-0.02em] text-white md:text-[32px]"
            >
              Correo Electrónico:
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-14 w-full rounded-[5px] border-[5px] border-black bg-[#d9d9d9] px-4 text-xl font-medium text-black focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="current-password"
              className="text-2xl font-medium tracking-[-0.02em] text-white md:text-[32px]"
            >
              Contraseña Actual:
            </label>
            <input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="h-14 w-full rounded-[5px] border-[5px] border-black bg-[#d9d9d9] px-4 text-xl font-medium text-black focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="new-password"
              className="text-2xl font-medium tracking-[-0.02em] text-white md:text-[32px]"
            >
              Nueva Contraseña:
            </label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Dejar vacío para no cambiar"
              className="h-14 w-full rounded-[5px] border-[5px] border-black bg-[#d9d9d9] px-4 text-xl font-medium text-black focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="bio"
              className="text-2xl font-medium tracking-[-0.02em] text-white md:text-[32px]"
            >
              Biografia:
            </label>
            <textarea
              id="bio"
              rows={5}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-[5px] border-[5px] border-black bg-[#d9d9d9] p-4 text-xl font-medium text-black focus:outline-none"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-[5px] border border-white/40 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Cerrar sesión
            </button>
          </div>
        </section>
      </form>
    </main>
  );
}
