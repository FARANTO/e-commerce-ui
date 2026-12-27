"use client";

import { ApiError, apiRequest } from "@/lib/api";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type TrackedOrder = {
  id: string;
  status:
    | "pending"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled";
  createdAt: string;
  total: number;
  items: Array<{
    productId: string;
    name: string;
    quantity: number;
  }>;
};

const canCancel = (status: TrackedOrder["status"]) =>
  status === "pending" || status === "processing";

const getStatusLabel = (status: TrackedOrder["status"]) => {
  if (status === "delivered") return "Delivered";
  if (status === "cancelled") return "Cancelled";
  return "In Process";
};

const OrdersPage = () => {
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSignedIn, setIsSignedIn] = useState(true);
  const [error, setError] = useState("");
  const [cancellingOrderId, setCancellingOrderId] = useState<string>();

  const loadOrders = useCallback(async () => {
    setError("");
    try {
      const records = await apiRequest<TrackedOrder[]>("/orders/mine");
      setOrders(records);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        setIsSignedIn(false);
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load your orders."
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const cancelOrder = async (orderId: string) => {
    setError("");
    setCancellingOrderId(orderId);
    try {
      const { order } = await apiRequest<{ order: TrackedOrder }>(
        `/orders/${encodeURIComponent(orderId)}/cancel`,
        { method: "POST" }
      );
      setOrders((currentOrders) =>
        currentOrders.map((current) =>
          current.id === order.id ? order : current
        )
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not cancel this order."
      );
    } finally {
      setCancellingOrderId(undefined);
    }
  };

  return (
    <main className="mx-auto mt-10 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Track orders</h1>
        <p className="mt-2 text-sm text-gray-500">
          Check the status of your orders and cancel orders that have not
          shipped.
        </p>
      </div>

      {!isLoading && !isSignedIn ? (
        <section
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"
        >
          <p>Sign in to track your orders.</p>
          <Link
            href="/login?mode=login"
            className="mt-3 inline-block font-medium underline"
          >
            Sign in
          </Link>
        </section>
      ) : error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : isLoading ? (
        <p className="py-8 text-center text-sm text-gray-500">
          Loading your orders...
        </p>
      ) : orders.length === 0 ? (
        <p className="rounded-lg border border-gray-200 p-6 text-sm text-gray-500">
          You do not have any orders yet.
        </p>
      ) : (
        <div className="flex flex-col gap-5">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-medium text-gray-900">
                    Order {order.id}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Placed {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    order.status === "delivered"
                      ? "bg-green-100 text-green-800"
                      : order.status === "cancelled"
                        ? "bg-gray-100 text-gray-700"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {getStatusLabel(order.status)}
                </span>
              </div>

              <ul className="mt-4 flex flex-col gap-2 border-t border-gray-100 pt-4 text-sm text-gray-600">
                {order.items.map((item, index) => (
                  <li
                    key={`${item.productId}-${index}`}
                    className="flex justify-between gap-4"
                  >
                    <span>{item.name}</span>
                    <span>Qty {item.quantity}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                <p className="text-sm font-medium text-gray-900">
                  Total: ${order.total.toFixed(2)}
                </p>
                {canCancel(order.status) && (
                  <button
                    type="button"
                    onClick={() => void cancelOrder(order.id)}
                    disabled={cancellingOrderId === order.id}
                    className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cancellingOrderId === order.id
                      ? "Cancelling..."
                      : "Cancel order"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};

export default OrdersPage;
