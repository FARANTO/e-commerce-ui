"use client";

import { DataTable } from "@/app/users/data-table";
import { apiRequest } from "@/lib/api";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminOrder, columns } from "./columns";

const OrdersPage = () => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setError("");
    try {
      setOrders(await apiRequest<AdminOrder[]>("/admin/orders"));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load orders."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateStatus = useCallback(
    async (id: string, status: AdminOrder["status"]) => {
      setError("");
      try {
        const updatedOrder = await apiRequest<AdminOrder>(
          `/admin/orders/${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            body: JSON.stringify({ status }),
          }
        );
        setOrders((current) =>
          current.map((order) => (order.id === id ? updatedOrder : order))
        );
        window.dispatchEvent(new Event("admin-data-changed"));
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not update order status."
        );
      }
    },
    []
  );

  const orderColumns = useMemo(() => columns(updateStatus), [updateStatus]);

  useEffect(() => {
    void loadOrders();
    window.addEventListener("admin-data-changed", loadOrders);
    return () => window.removeEventListener("admin-data-changed", loadOrders);
  }, [loadOrders]);

  return (
    <div>
      <div className="mb-8 rounded-md bg-secondary px-4 py-2">
        <h1 className="font-semibold">All Orders</h1>
      </div>
      {error && (
        <p role="alert" className="mb-4 rounded-md bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {isLoading ? (
        <p className="py-8 text-sm text-muted-foreground">Loading orders...</p>
      ) : (
        <DataTable columns={orderColumns} data={orders} />
      )}
    </div>
  );
};

export default OrdersPage;
