"use client";

import Image from "next/image";
import Link from "next/link";
import SearchBar from "./SearchBar";
import { Bell, Home } from "lucide-react";
import ShoppingCartIcon from "./ShoppingCartIcon";
import { useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";

type AuthUser = {
  email: string;
  role: "customer" | "admin";
};

const Navbar = () => {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    apiRequest<{ user: AuthUser }>("/auth/me")
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch((error: unknown) => {
        if (!(error instanceof ApiError && error.status === 401)) {
          console.error("Could not check the current sign-in session.", error);
        }
      });
  }, []);

  const signOut = async () => {
    try {
      await apiRequest<void>("/auth/logout", { method: "POST" });
      setUser(null);
    } catch (error) {
      console.error("Could not sign out.", error);
    }
  };

  return (
    <nav className="w-full flex items-center justify-between border-b border-gray-200 pb-4">
      {/* LEFT */}
      <Link href="/" className="flex items-center">
        <Image
          src="/logo.png"
          alt="TrendLama"
          width={36}
          height={36}
          className="w-6 h-6 md:w-9 md:h-9"
        />
        <p className="hidden md:block text-md font-medium tracking-wider">
          TRENDSERVICE.
        </p>
      </Link>
      {/* RIGHT */}
      <div className="flex items-center gap-6">
        <SearchBar />
        <Link href="/">
          <Home className="w-4 h-4 text-gray-600"/>
        </Link>
        <Bell className="w-4 h-4 text-gray-600"/>
        <ShoppingCartIcon/>
        {user ? (
          <div className="flex items-center gap-3 text-sm">
            {user.role === "admin" && (
              <a
                href={process.env.NEXT_PUBLIC_ADMIN_URL ?? "http://localhost:3001"}
                className="text-gray-700 hover:text-black"
              >
                Admin
              </a>
            )}
            <span className="hidden text-gray-500 md:inline">{user.email}</span>
            <button type="button" onClick={signOut} className="hover:underline">
              Sign out
            </button>
          </div>
        ) : (
          <Link href="/login">Sign in</Link>
        )}
      </div>
    </nav>
  );
};

export default Navbar;