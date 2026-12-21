"use client";

import { apiRequest, notifyAdminDataChanged } from "@/lib/api";
import { useCallback, useEffect, useState } from "react";
import { User, columns } from "./columns";
import { DataTable } from "./data-table";

const UsersPage = () => {
  const [data, setData] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setError("");
    try {
      const users = await apiRequest<User[]>("/admin/users");
      setData(
        users.map((user) => ({
          ...user,
          fullName: user.fullName || user.email,
        }))
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load customers."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deactivateUsers = useCallback(async (selected: User[]) => {
    setError("");
    try {
      await Promise.all(
        selected.map((user) =>
          apiRequest(`/admin/users/${encodeURIComponent(user.id)}`, {
            method: "PATCH",
            body: JSON.stringify({ status: "inactive" }),
          })
        )
      );
      setData((current) =>
        current.map((user) =>
          selected.some((item) => item.id === user.id)
            ? { ...user, status: "inactive" }
            : user
        )
      );
      notifyAdminDataChanged();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not deactivate the selected customers."
      );
    }
  }, []);

  useEffect(() => {
    void loadUsers();
    window.addEventListener("admin-data-changed", loadUsers);
    return () => window.removeEventListener("admin-data-changed", loadUsers);
  }, [loadUsers]);

  return (
    <div>
      <div className="mb-8 rounded-md bg-secondary px-4 py-2">
        <h1 className="font-semibold">All Customers</h1>
      </div>
      {error ? (
        <p role="alert" className="rounded-md bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : isLoading ? (
        <p className="py-8 text-sm text-muted-foreground">Loading customers...</p>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          onDeleteRows={deactivateUsers}
        />
      )}
    </div>
  );
};

export default UsersPage;
