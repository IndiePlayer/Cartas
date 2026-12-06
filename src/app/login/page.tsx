"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const supabase = createClient();

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setMessage({ type: "error", text: error.message });
        setLoading(false);
        return;
      }

      router.push("/profile");
      router.refresh();
    } else {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            username: username.trim() || undefined,
          },
        },
      });

      if (error) {
        setMessage({ type: "error", text: error.message });
        setLoading(false);
        return;
      }

      setMessage({
        type: "success",
        text: "Cuenta creada. Si Supabase requiere confirmación, revisa tu correo.",
      });
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#1c1b1b]">
      <Navbar variant="red" />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-12">
        <div className="rounded-xl border border-zinc-700 bg-[#262526] p-8 shadow-xl">
          <h1 className="text-3xl font-bold tracking-[-0.02em] text-white">
            {mode === "login" ? "Iniciar Sesión" : "Crear Cuenta"}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Accede para gestionar tu colección, perfil y canjear códigos.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            {mode === "register" && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-username"
                  className="text-sm font-medium text-zinc-200"
                >
                  Nombre de usuario
                </label>
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-11 rounded-md border-2 border-black bg-[#d9d9d9] px-3 text-black focus:outline-none"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="auth-email"
                className="text-sm font-medium text-zinc-200"
              >
                Correo Electrónico
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-md border-2 border-black bg-[#d9d9d9] px-3 text-black focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="auth-password"
                className="text-sm font-medium text-zinc-200"
              >
                Contraseña
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-md border-2 border-black bg-[#d9d9d9] px-3 text-black focus:outline-none"
              />
            </div>

            {message && (
              <p
                className={`rounded-md px-3 py-2 text-sm ${
                  message.type === "error"
                    ? "bg-red-950/70 text-red-200 border border-red-500/40"
                    : "bg-emerald-950/70 text-emerald-200 border border-emerald-500/40"
                }`}
              >
                {message.text}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 h-12 rounded-lg bg-[#f4b743] text-lg font-semibold text-black transition hover:bg-[#e5a832] disabled:opacity-60"
            >
              {loading
                ? "Procesando..."
                : mode === "login"
                ? "Entrar"
                : "Registrarme"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-zinc-400">
            {mode === "login" ? (
              <>
                ¿No tienes cuenta?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setMessage(null);
                  }}
                  className="font-semibold text-[#f4b743] hover:underline"
                >
                  Regístrate aquí
                </button>
              </>
            ) : (
              <>
                ¿Ya tienes cuenta?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setMessage(null);
                  }}
                  className="font-semibold text-[#f4b743] hover:underline"
                >
                  Inicia sesión
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
