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
    if (mode === "register" && !username.trim()) {
      setMessage({ type: "error", text: "Escribe un nombre de usuario." });
      return;
    }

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
            username: username.trim(),
          },
          emailRedirectTo: new URL(
            "/auth/callback",
            window.location.origin
          ).toString(),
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
    <div className="app-shell flex min-h-screen flex-col">
      <Navbar variant="red" />
      <main className="login-layout">
        <div className="login-card">
          <p className="eyebrow">{mode === "login" ? "Qué bueno verte" : "Únete a la colección"}</p>
          <h1 className="page-title">
            {mode === "login" ? "Iniciar Sesión" : "Crear Cuenta"}
          </h1>
          <p className="page-subtitle">
            Accede para gestionar tu colección, perfil y canjear códigos.
          </p>

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === "register" && (
              <div className="form-field">
                <label
                  htmlFor="reg-username"
                  className="field-label"
                >
                  Nombre de usuario
                </label>
                <input
                  id="reg-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="field-input"
                />
              </div>
            )}

            <div className="form-field">
              <label
                htmlFor="auth-email"
                className="field-label"
              >
                Correo Electrónico
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field-input"
              />
            </div>

            <div className="form-field">
              <label
                htmlFor="auth-password"
                className="field-label"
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
                className="field-input"
              />
            </div>

            {message && (
              <p
                className={`status-message ${
                  message.type === "error"
                    ? "status-error"
                    : "status-success"
                }`}
              >
                {message.text}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="button-primary w-full"
            >
              {loading
                ? "Procesando..."
                : mode === "login"
                ? "Entrar"
                : "Registrarme"}
            </button>
          </form>

          <div className="auth-switch">
            {mode === "login" ? (
              <>
                ¿No tienes cuenta?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setMessage(null);
                  }}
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
