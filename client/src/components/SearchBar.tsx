"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

const SearchBar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");

  useEffect(() => {
    setSearch(new URLSearchParams(window.location.search).get("search") ?? "");
  }, [pathname]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams(window.location.search);
    const value = search.trim();
    if (value) params.set("search", value);
    else params.delete("search");
    const query = params.toString();
    const targetPath = window.location.pathname === "/products" ? pathname : "/products";
    router.push(`${targetPath}${query ? `?${query}` : ""}`, { scroll: false });
  };

  return (
    <form
      onSubmit={submitSearch}
      className="hidden items-center gap-2 rounded-md px-2 py-1 shadow-md ring-1 ring-gray-300 sm:flex"
      role="search"
    >
      <Search className="w-4 h-4 text-gray-500" />
      <input
        id="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search products..."
        className="w-36 text-sm outline-0"
        aria-label="Search products"
      />
      <button type="submit" className="sr-only">
        Search
      </button>
    </form>
  );
};

export default SearchBar;
