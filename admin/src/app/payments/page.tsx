"use client";

import { apiRequest } from "@/lib/api";
import { useCallback, useEffect, useState } from "react";
import { Payment, columns } from "./columns";
import { DataTable } from "./data-table";

const PaymentsPage = () => {
  const [data, setData] = useState<Payment[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadPayments = useCallback(async () => {
    setError("");
    try {
      setData(await apiRequest<Payment[]>("/admin/payments"));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load payment records."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPayments();
    window.addEventListener("admin-data-changed", loadPayments);
    return () => window.removeEventListener("admin-data-changed", loadPayments);
  }, [loadPayments]);

  return (
    <div>
      <div className="mb-8 rounded-md bg-secondary px-4 py-2">
        <h1 className="font-semibold">All Payments</h1>
      </div>
      {error ? (
        <p role="alert" className="rounded-md bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : isLoading ? (
        <p className="py-8 text-sm text-muted-foreground">Loading payments...</p>
      ) : (
        <DataTable columns={columns} data={data} />
      )}
    </div>
  );
};

export default PaymentsPage;
