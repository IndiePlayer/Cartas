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

  const bgClass = isYellow ? "bg-[#ba0609]" : "bg-[#ba0609]";
  const textClass = "text-[#eaeaea]";
  const logoSrc = "/assets/logo-cards-light.svg";
  const sepSrc = "/assets/nav-separator-light.svg";

  return (
    <header className={`${bgClass} ${textClass} site-header w-full`}>
      <div className="navbar-inner">
        <Link href="/" className="navbar-brand">
          <Image
            src={logoSrc}
            alt="Colección TCG"
            width={56}
            height={55}
            className="navbar-logo"
            priority
          />
          <span className="navbar-brand-name">
            Colección
            <br className="sm:hidden" /> TCG
          </span>
        </Link>

        <nav className="navbar-links">
          <Link
            href="/"
            className={pathname === "/" ? "nav-active" : ""}
          >
            Inicio
          </Link>

          <Image
            src={sepSrc}
            alt=""
            width={18}
            height={18}
            className="nav-separator"
          />

          <Link
            href="/profile"
            className={pathname === "/profile" ? "nav-active" : ""}
          >
            User
          </Link>

          <Image
            src={sepSrc}
            alt=""
            width={18}
            height={18}
            className="nav-separator"
          />

          <Link
            href="/redeem"
            className={pathname === "/redeem" ? "nav-active" : ""}
          >
            Ingresar Codigo
          </Link>

          <Image
            src={sepSrc}
            alt=""
            width={18}
            height={18}
            className="nav-separator"
          />

          <Link
            href="/final"
            className={pathname === "/final" ? "nav-active" : ""}
          >
            Completado
          </Link>
        </nav>
      </div>
    </header>
  );
}
