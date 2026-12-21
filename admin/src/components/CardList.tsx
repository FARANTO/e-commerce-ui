"use client";

import { apiRequest } from "@/lib/api";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardFooter, CardTitle } from "./ui/card";

type DashboardProduct = {
  id: string;
  name: string;
  price: number;
  sold: number;
  images: Record<string, string>;
  colors: string[];
};

type DashboardOrder = {
  id: string;
  customerName: string;
  total: number;
  status: string;
  items: Array<{ image: string }>;
};

type DashboardData = {
  popularProducts: DashboardProduct[];
  latestOrders: DashboardOrder[];
};

const CardList = ({ title }: { title: string }) => {
  const [data, setData] = useState<DashboardData>();
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<DashboardData>("/admin/dashboard")
      .then(setData)
      .catch((requestError: unknown) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load dashboard records."
        )
      );
  }, []);

  const showProducts = title === "Popular Products";
  const products = data?.popularProducts ?? [];
  const latestOrders = data?.latestOrders ?? [];

  return (
    <div>
      <h1 className="mb-6 text-lg font-medium">{title}</h1>
      {error && <p role="alert" className="mb-2 text-xs text-red-600">{error}</p>}
      {showProducts ? (
        <div className="flex flex-col gap-2">
          {products.map((product) => (
            <Card
              key={product.id}
              className="flex-row items-center justify-between gap-4 p-4"
            >
              <div className="relative h-12 w-12 overflow-hidden rounded-sm">
                <Image
                  src={product.images[product.colors[0]] ?? "/logo.svg"}
                  alt={product.name}
                  fill
                  className="object-cover"
                />
              </div>
              <CardContent className="flex-1 p-0">
                <CardTitle className="text-sm font-medium">
                  {product.name}
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {product.sold} sold
                </p>
              </CardContent>
              <CardFooter className="p-0">
                ${product.price.toFixed(2)}
              </CardFooter>
            </Card>
          ))}
          {data && products.length === 0 && (
            <p className="text-sm text-muted-foreground">No sales yet.</p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {latestOrders.map((order) => (
            <Card
              key={order.id}
              className="flex-row items-center justify-between gap-4 p-4"
            >
              <div className="relative h-12 w-12 overflow-hidden rounded-sm">
                <Image
                  src={order.items[0]?.image ?? "/logo.svg"}
                  alt="Order item"
                  fill
                  className="object-cover"
                />
              </div>
              <CardContent className="flex-1 p-0">
                <CardTitle className="text-sm font-medium">
                  {order.id}
                </CardTitle>
                <Badge variant="secondary">
                  {order.customerName || "Customer"} · {order.status}
                </Badge>
              </CardContent>
              <CardFooter className="p-0">${order.total.toFixed(2)}</CardFooter>
            </Card>
          ))}
          {data && latestOrders.length === 0 && (
            <p className="text-sm text-muted-foreground">No orders yet.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default CardList;
