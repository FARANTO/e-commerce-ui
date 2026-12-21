"use client";

import { apiRequest, notifyAdminDataChanged } from "@/lib/api";
import { useCallback, useEffect, useState } from "react";
import { Product, columns } from "./columns";
import { DataTable } from "./data-table";

const ProductsPage = () => {
  const [data, setData] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setError("");
    try {
      setData(await apiRequest<Product[]>("/admin/products"));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load products."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deactivateProducts = useCallback(async (selected: Product[]) => {
    setError("");
    try {
      await Promise.all(
        selected.map((product) =>
          apiRequest(`/admin/products/${encodeURIComponent(String(product.id))}`, {
            method: "DELETE",
          })
        )
      );
      setData((current) =>
        current.filter(
          (product) =>
            !selected.some((item) => String(item.id) === String(product.id))
        )
      );
      notifyAdminDataChanged();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not deactivate the selected products."
      );
    }
  }, []);

  useEffect(() => {
    void loadProducts();
    window.addEventListener("admin-data-changed", loadProducts);
    return () => window.removeEventListener("admin-data-changed", loadProducts);
  }, [loadProducts]);

  return (
    <div>
      <div className="mb-8 rounded-md bg-secondary px-4 py-2">
        <h1 className="font-semibold">All Products</h1>
      </div>
      {error ? (
        <p role="alert" className="rounded-md bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : isLoading ? (
        <p className="py-8 text-sm text-muted-foreground">Loading products...</p>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          onDeleteRows={deactivateProducts}
        />
      )}
    </div>
  );
};

export default ProductsPage;
