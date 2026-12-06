"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavbarProps {
  variant?: "red" | "yellow";
}

export function Navbar({ variant = "red" }: NavbarProps) {
  const pathname = usePathname();
  const isYellow = variant === "yellow";

  const bgClass = isYellow ? "bg-[#f2ae2e]" : "bg-[#ba0609]";
  const textClass = isYellow ? "text-black" : "text-[#eaeaea]";
  const logoSrc = isYellow
    ? "/assets/logo-cards-dark.svg"
    : "/assets/logo-cards-light.svg";
  const sepSrc = isYellow
    ? "/assets/nav-separator-dark.svg"
    : "/assets/nav-separator-light.svg";

  return (
    <header className={`${bgClass} ${textClass} w-full`}>
      <div className="mx-auto flex min-h-[104px] max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4 md:px-10">
        <Link href="/" className="flex items-center gap-4 group">
          <Image
            src={logoSrc}
            alt="Colección TCG"
            width={56}
            height={55}
            className="h-12 w-12 shrink-0 object-contain transition-transform group-hover:scale-105 md:h-14 md:w-14"
            priority
          />
          <span className="text-2xl font-bold leading-tight tracking-[-0.02em] md:text-[32px]">
            Coleccion
            <br className="sm:hidden" /> TCG
          </span>
        </Link>

        <nav className="flex items-center gap-3 text-lg font-bold tracking-[-0.02em] sm:gap-4 sm:text-xl md:text-[26px]">
          <Link
            href="/"
            className={`transition-opacity hover:opacity-80 ${
              pathname === "/" ? "underline underline-offset-8 decoration-2" : ""
            }`}
          >
            Inicio
          </Link>

          <Image
            src={sepSrc}
            alt=""
            width={18}
            height={18}
            className="h-4 w-4 shrink-0"
          />

          <Link
            href="/profile"
            className={`transition-opacity hover:opacity-80 ${
              pathname === "/profile"
                ? "underline underline-offset-8 decoration-2"
                : ""
            }`}
          >
            User
          </Link>

          <Image
            src={sepSrc}
            alt=""
            width={18}
            height={18}
            className="h-4 w-4 shrink-0"
          />

          <Link
            href="/redeem"
            className={`transition-opacity hover:opacity-80 ${
              pathname === "/redeem"
                ? "underline underline-offset-8 decoration-2"
                : ""
            }`}
          >
            Ingresar Codigo
          </Link>
        </nav>
      </div>
    </header>
  );
}
