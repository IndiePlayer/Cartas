"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Card, Profile } from "@/types/database";

interface ProfileClientProps {
  userId: string;
  initialEmail: string;
  initialProfile: Profile | null;
  catalogCards: Card[];
  ownedCardIds: string[];
}

export function ProfileClient({
  userId,
  initialEmail,
  initialProfile,
  catalogCards,
  ownedCardIds,
}: ProfileClientProps) {
  const router = useRouter();
  const [username, setUsername] = useState(initialProfile?.username ?? "");
  const [email, setEmail] = useState(initialEmail);
  const [newPassword, setNewPassword] = useState("");
  const [bio, setBio] = useState(initialProfile?.bio ?? "");
  const [favoriteCardId, setFavoriteCardId] = useState(
    ownedCardIds.includes(initialProfile?.favorite_card_id ?? "")
      ? initialProfile?.favorite_card_id ?? ""
      : ""
  );
  const [favoriteQuery, setFavoriteQuery] = useState(() => {
    const savedCard = catalogCards.find(
      (card) => card.id === initialProfile?.favorite_card_id
    );
    return savedCard && ownedCardIds.includes(savedCard.id)
      ? `${savedCard.card_code} — ${savedCard.name}`
      : "";
  });
  const [favoriteSearchOpen, setFavoriteSearchOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(initialProfile?.avatar_url ?? null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarImageFailed, setAvatarImageFailed] = useState(false);
  const [avatarStatusMessage, setAvatarStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [favoriteImageFailed, setFavoriteImageFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const favoriteCard =
    catalogCards.find(
      (card) => card.id === favoriteCardId && ownedCardIds.includes(card.id)
    ) ?? null;
  const favoriteSearchResults = catalogCards
    .filter((card) => {
      const query = favoriteQuery.trim().toLowerCase();
      if (!query) return true;

      const requestedNumber = query.match(/^#?0*(\d+)$/)?.[1];
      const cardNumber = card.card_code.match(/^#?0*(\d+)(?:[-_\s]|$)/)?.[1];
      const matchesCode = requestedNumber
        ? cardNumber === requestedNumber
        : card.card_code.toLowerCase().includes(query);

      return card.name.toLowerCase().includes(query) || matchesCode;
    })
    .slice(0, 8);

  useEffect(
    () => () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    },
    [avatarPreview]
  );

  async function handleAvatarChange(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAvatarStatusMessage({
        type: "error",
        text: "El archivo debe ser una imagen.",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarStatusMessage({
        type: "error",
        text: "La imagen debe pesar 5 MB o menos.",
      });
      return;
    }

    setAvatarPreview(URL.createObjectURL(file));
    setAvatarImageFailed(false);
    setAvatarUploading(true);
    setAvatarStatusMessage(null);

    try {
      const supabase = createClient();
      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const filePath = `${userId}/${Date.now()}-${safeFileName}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { contentType: file.type });

      if (uploadError) {
        setAvatarPreview(null);
        setAvatarStatusMessage({
          type: "error",
          text: `No se pudo subir la foto: ${uploadError.message}`,
        });
        return;
      }

      const { data: publicUrl } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);
      const { data: updatedProfile, error: profileError } = await supabase
        .from("profiles")
        .update({
          avatar_url: publicUrl.publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)
        .select("id")
        .maybeSingle();

      if (profileError || !updatedProfile) {
        setAvatarPreview(null);
        setAvatarStatusMessage({
          type: "error",
          text: profileError
            ? `La foto se subió, pero no se pudo guardar en el perfil: ${profileError.message}`
            : "La foto se subió, pero no se encontró el perfil para guardarla.",
        });
        return;
      }

      setAvatarUrl(publicUrl.publicUrl);
      setAvatarPreview(null);
      setAvatarStatusMessage({
        type: "success",
        text: "Foto de perfil guardada.",
      });
      router.refresh();
    } catch (error) {
      setAvatarPreview(null);
      setAvatarStatusMessage({
        type: "error",
        text: `No se pudo guardar la foto: ${
          error instanceof Error ? error.message : "error de conexión."
        }`,
      });
    } finally {
      setAvatarUploading(false);
    }
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (avatarUploading) {
      setStatusMessage({
        type: "error",
        text: "Espera a que termine de guardarse la foto de perfil.",
      });
      return;
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim();

    if (!cleanUsername || !cleanEmail) {
      setStatusMessage({
        type: "error",
        text: "El nombre de usuario y el correo son obligatorios.",
      });
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setStatusMessage({
        type: "error",
        text: "La nueva contraseña debe tener al menos 6 caracteres.",
      });
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    const supabase = createClient();

    const { error: profileError } = await supabase.from("profiles").upsert({
      id: userId,
      username: cleanUsername,
      email: initialEmail,
      avatar_url: avatarUrl,
      bio: bio.trim() || null,
      favorite_card_id: favoriteCardId || null,
      updated_at: new Date().toISOString(),
    });

    if (profileError) {
      setSaving(false);
      setStatusMessage({
        type: "error",
        text: `Error al guardar perfil: ${profileError.message}`,
      });
      return;
    }

    if (cleanEmail !== initialEmail) {
      const { error: emailError } = await supabase.auth.updateUser({
        email: cleanEmail,
      });
      if (emailError) {
        setSaving(false);
        setStatusMessage({
          type: "error",
          text: `Perfil guardado, pero falló el cambio de correo: ${emailError.message}`,
        });
        return;
      }
    }

    if (newPassword) {
      const { error: passwordError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (passwordError) {
        setSaving(false);
        setStatusMessage({
          type: "error",
          text: `Perfil guardado, pero falló el cambio de contraseña: ${passwordError.message}`,
        });
        return;
      }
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
    const { error } = await supabase.auth.signOut();
    if (error) {
      setStatusMessage({
        type: "error",
        text: `No se pudo cerrar sesión: ${error.message}`,
      });
      return;
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <main className="page-container flex-1">
      <section className="collection-hero">
        <div>
          <p className="eyebrow">Tu espacio personal</p>
          <h1 className="page-title">Mi perfil</h1>
          <p className="page-subtitle">Personaliza tu cuenta y tu carta favorita.</p>
        </div>
      </section>

      <form onSubmit={handleSave} className="profile-layout">
        <section className="profile-aside">
          <div className="avatar-card">
            <div className="avatar-frame">
              {avatarPreview || avatarUrl ? (
                avatarImageFailed ? (
                  <span className="avatar-image-fallback">
                    No se pudo cargar la foto
                  </span>
                ) : (
                  <Image
                    src={avatarPreview ?? avatarUrl ?? ""}
                    alt="Foto de perfil"
                    fill
                    unoptimized
                    onError={() => {
                      setAvatarImageFailed(true);
                      setAvatarStatusMessage({
                        type: "error",
                        text: "La foto se guardó, pero no se pudo mostrar.",
                      });
                    }}
                    className="object-cover"
                  />
                )
              ) : (
                <Image
                  src="/assets/avatar-upload.svg"
                  alt=""
                  width={144}
                  height={144}
                  className="h-28 w-28 object-contain opacity-75"
                />
              )}
            </div>
            <h2>Foto de perfil</h2>
            <p>JPG, PNG o GIF · máximo 5 MB</p>
            <label className="button-secondary cursor-pointer">
              {avatarUploading ? "Subiendo foto..." : "Elegir imagen"}
              <input
                type="file"
                accept="image/*"
                className="avatar-file-input"
                disabled={avatarUploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  void handleAvatarChange(file);
                }}
              />
            </label>
            <p
              className={`avatar-upload-hint ${
                avatarStatusMessage
                  ? `avatar-upload-${avatarStatusMessage.type}`
                  : ""
              }`}
              aria-live="polite"
            >
              {avatarStatusMessage?.text ??
                (avatarUploading
                  ? "Guardando tu foto en el perfil..."
                  : avatarUrl
                    ? "Tu foto de perfil está guardada."
                    : "La foto se guardará al seleccionarla.")}
            </p>
          </div>

          <div className="favorite-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">La elegida</p>
                <h2>Carta favorita</h2>
              </div>
            </div>
            <div className="favorite-card-art">
              {favoriteCard?.image_url && !favoriteImageFailed ? (
                <Image
                  src={favoriteCard.image_url}
                  alt={favoriteCard.name}
                  fill
                  sizes="280px"
                  loading="eager"
                  unoptimized
                  onError={() => setFavoriteImageFailed(true)}
                  className="object-cover"
                />
              ) : (
                <span>
                  {favoriteCard
                    ? "Imagen no disponible"
                    : "Elige tu favorita"}
                </span>
              )}
            </div>
            <div
              className="favorite-combobox"
              onBlur={(event) => {
                const nextTarget = event.relatedTarget;
                if (
                  !(nextTarget instanceof Node) ||
                  !event.currentTarget.contains(nextTarget)
                ) {
                  setFavoriteSearchOpen(false);
                }
              }}
            >
              <span className="field-label">Carta favorita</span>
              <button
                type="button"
                className="favorite-trigger field-input"
                aria-haspopup="listbox"
                aria-expanded={favoriteSearchOpen}
                aria-controls="favorite-card-options"
                onClick={() => {
                  const opening = !favoriteSearchOpen;
                  setFavoriteSearchOpen(opening);
                  if (opening) setFavoriteQuery("");
                }}
              >
                <span>
                  {favoriteCard
                    ? `${favoriteCard.card_code} — ${favoriteCard.name}`
                    : "Buscar una carta descubierta"}
                </span>
                <span aria-hidden="true">{favoriteSearchOpen ? "⌃" : "⌄"}</span>
              </button>
              {favoriteSearchOpen && (
                <div className="favorite-options">
                  <label
                    htmlFor="favorite-card-search"
                    className="sr-only"
                  >
                    Buscar carta favorita por nombre o número
                  </label>
                  <input
                    id="favorite-card-search"
                    type="search"
                    autoFocus
                    autoComplete="off"
                    value={favoriteQuery}
                    onChange={(event) => {
                      setFavoriteQuery(event.target.value);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setFavoriteSearchOpen(false);
                      if (event.key === "Enter" && favoriteSearchResults[0]) {
                        event.preventDefault();
                        const card = favoriteSearchResults[0];
                        setFavoriteCardId(card.id);
                        setFavoriteImageFailed(false);
                        setFavoriteQuery(`${card.card_code} — ${card.name}`);
                        setFavoriteSearchOpen(false);
                      }
                    }}
                    placeholder="Escribe un nombre o número, por ejemplo 22"
                    className="field-input"
                  />
                  <div
                    id="favorite-card-options"
                    className="favorite-option-list"
                    role="listbox"
                    aria-label="Cartas disponibles y bloqueadas"
                  >
                    {favoriteSearchResults.length > 0 ? (
                      favoriteSearchResults.map((card) => {
                        const isOwned = ownedCardIds.includes(card.id);
                        return (
                          <button
                            key={card.id}
                            type="button"
                            role="option"
                            disabled={!isOwned}
                            aria-selected={favoriteCardId === card.id}
                            className={`favorite-option ${
                              isOwned ? "" : "favorite-option-locked"
                            }`}
                            onClick={() => {
                              setFavoriteCardId(card.id);
                              setFavoriteImageFailed(false);
                              setFavoriteQuery(
                                `${card.card_code} — ${card.name}`
                              );
                              setFavoriteSearchOpen(false);
                            }}
                          >
                            <span>{card.card_code}</span>
                            <span>
                              {isOwned
                                ? card.name
                                : "Bloqueada · canjea su sobre"}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <p className="favorite-empty">
                        No hay cartas con esa búsqueda.
                      </p>
                    )}
                  </div>
                  {favoriteCardId && (
                    <button
                      type="button"
                      className="favorite-clear"
                      onClick={() => {
                        setFavoriteCardId("");
                        setFavoriteImageFailed(false);
                        setFavoriteQuery("");
                        setFavoriteSearchOpen(false);
                      }}
                    >
                      Quitar carta favorita
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="profile-form-card">
          <div className="profile-fields">
            <div className="form-field">
              <label htmlFor="username" className="field-label">
                Nombre de usuario
              </label>
              <input
                id="username"
                type="text"
                required
                maxLength={40}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="field-input"
              />
            </div>
            <div className="form-field">
              <label htmlFor="email" className="field-label">
                Correo electrónico
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="field-input"
              />
            </div>
            <div className="form-field">
              <label htmlFor="bio" className="field-label">Biografía</label>
              <textarea
                id="bio"
                rows={4}
                maxLength={240}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                className="field-input resize-y"
                placeholder="Cuéntanos algo sobre ti..."
              />
            </div>
            <div className="form-field">
              <label htmlFor="new-password" className="field-label">
                Nueva contraseña
              </label>
              <input
                id="new-password"
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Deja vacío para mantener la actual"
                className="field-input"
              />
            </div>
          </div>

          {statusMessage && (
            <p
              role="status"
              className={`status-message ${
                statusMessage.type === "success"
                  ? "status-success"
                  : "status-error"
              }`}
            >
              {statusMessage.text}
            </p>
          )}

          <div className="profile-actions">
            <button type="button" onClick={handleSignOut} className="button-quiet">
              Cerrar sesión
            </button>
            <button
              type="submit"
              disabled={saving || avatarUploading}
              className="button-primary"
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </section>
      </form>
    </main>
  );
}
