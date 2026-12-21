"use client";

import { ColumnDef } from "@tanstack/react-table";

export type AdminOrder = {
  id: string;
  customerName: string;
  customerEmail: string;
  items: Array<{ name: string; quantity: number; size: string; color: string }>;
  total: number;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
  createdAt: string;
};

const orderStatuses: AdminOrder["status"][] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export const columns = (
  onStatusChange: (id: string, status: AdminOrder["status"]) => void
): ColumnDef<AdminOrder>[] => [
  {
    accessorKey: "id",
    header: "Order",
  },
  {
    accessorKey: "customerName",
    header: "Customer",
    cell: ({ row }) => (
      <div>
        <p>{row.original.customerName}</p>
        <p className="text-xs text-muted-foreground">
          {row.original.customerEmail}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "items",
    header: "Items",
    cell: ({ row }) => (
      <div className="max-w-xs text-xs">
        {row.original.items.length
          ? row.original.items
          .map(
            (item) =>
              `${item.name} (${item.size}, ${item.color}) × ${item.quantity}`
          )
          .join(", ")
          : "Manually recorded order"}
      </div>
    ),
  },
  {
    accessorKey: "total",
    header: "Total",
    cell: ({ row }) => `$${row.original.total.toFixed(2)}`,
  },
  {
    accessorKey: "createdAt",
    header: "Placed",
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleString(),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <select
        aria-label={`Update status for order ${row.original.id}`}
        className="rounded border bg-background px-2 py-1 text-xs"
        value={row.original.status}
        onChange={(event) =>
          onStatusChange(
            row.original.id,
            event.target.value as AdminOrder["status"]
          )
        }
      >
        {orderStatuses.map((status) => (
          <option value={status} key={status}>
            {status}
          </option>
        ))}
      </select>
    ),
  },
];
