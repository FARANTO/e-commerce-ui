"use client";

import { apiRequest } from "@/lib/api";
import { ProductsType } from "@/types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Categories from "./Categories";
import Filter from "./Filter";
import ProductCard from "./ProductCard";

const ProductList = ({
  category,
  params,
}: {
  category?: string;
  params: "homepage" | "products";
}) => {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const selectedCategory = searchParams.get("category") ?? category;
  const [products, setProducts] = useState<ProductsType>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams(queryString);
    if (category && !query.has("category")) query.set("category", category);

    setIsLoading(true);
    setError("");
    apiRequest<ProductsType>(`/products${query.size ? `?${query}` : ""}`)
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load products."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, queryString]);

  return (
    <div className="w-full">
      <Categories />
      {params === "products" && <Filter />}
      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : isLoading ? (
        <p className="py-12 text-center text-sm text-gray-500">
          Loading products...
        </p>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-gray-500">
          No products found. Try another category or search.
        </p>
      )}
      <Link
        href={
          selectedCategory
            ? `/products?category=${encodeURIComponent(selectedCategory)}`
            : "/products"
        }
        className="mt-4 flex justify-end text-sm text-gray-500 underline"
      >
        View all products
      </Link>
    </div>
  );
};

export default ProductList;
