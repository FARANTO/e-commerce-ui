"use client";

import { apiRequest } from "@/lib/api";
import {
  Briefcase,
  Footprints,
  Glasses,
  Hand,
  ShoppingBasket,
  Shirt,
  Tag,
  Venus,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

type Category = {
  id: string;
  name: string;
  slug: string;
};

const iconBySlug: Record<string, typeof ShoppingBasket> = {
  "t-shirts": Shirt,
  shoes: Footprints,
  accessories: Glasses,
  bags: Briefcase,
  dresses: Venus,
  jackets: Shirt,
  gloves: Hand,
};

const Categories = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<Category[]>("/categories")
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load product categories."
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedCategory = searchParams.get("category") ?? "all";

  const handleChange = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug === "all") params.delete("category");
    else params.set("category", slug);
    const query = params.toString();
    router.push(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-gray-100 p-2 mb-4 text-sm sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
        <button
          type="button"
          className={`flex items-center justify-center gap-2 rounded-md px-2 py-1 ${
            selectedCategory === "all" ? "bg-white" : "text-gray-500"
          }`}
          onClick={() => handleChange("all")}
        >
          <ShoppingBasket className="w-4 h-4" />
          All
        </button>
        {categories.map((category) => {
          const Icon = iconBySlug[category.slug] ?? Tag;
          return (
            <button
              type="button"
              className={`flex items-center justify-center gap-2 rounded-md px-2 py-1 ${
                category.slug === selectedCategory
                  ? "bg-white"
                  : "text-gray-500"
              }`}
              key={category.id}
              onClick={() => handleChange(category.slug)}
            >
              <Icon className="w-4 h-4" />
              {category.name}
            </button>
          );
        })}
      </div>
      {error && <p className="mb-3 text-xs text-red-600">{error}</p>}
    </div>
  );
};

export default Categories;
