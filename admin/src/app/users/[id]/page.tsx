"use client";

import EditUser from "@/components/EditUser";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { apiRequest } from "@/lib/api";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

type CustomerProfile = {
  id: string;
  avatar: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  status: "active" | "inactive";
  createdAt: string;
};

type CustomerOrder = {
  id: string;
  total: number;
  status: string;
  createdAt: string;
  items: Array<{ name: string; quantity: number; size: string; color: string }>;
};

type CustomerDetailResponse = {
  user: CustomerProfile;
  orders: CustomerOrder[];
  totalSpent: number;
};

const SingleUserPage = () => {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<CustomerDetailResponse>();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<CustomerDetailResponse>(
      `/admin/users/${encodeURIComponent(id)}`
    )
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load customer details."
          );
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <p role="alert" className="rounded-md bg-red-50 p-4 text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (!detail) {
    return <p className="py-8 text-sm text-muted-foreground">Loading customer...</p>;
  }

  const { user, orders, totalSpent } = detail;
  const initials = user.fullName
    ? user.fullName
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
    : user.email.slice(0, 2).toUpperCase();

  return (
    <div>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/users">Customers</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{user.fullName || user.email}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_2fr]">
        <section className="space-y-6">
          <div className="rounded-lg bg-primary-foreground p-5">
            <div className="flex items-center gap-3">
              <Avatar className="size-12">
                <AvatarImage src={user.avatar} alt="" />
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-xl font-semibold">
                  {user.fullName || "Customer"}
                </h1>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <p className="mt-4 text-sm">
              Status:{" "}
              <span className="font-medium capitalize">{user.status}</span>
            </p>
          </div>

          <div className="rounded-lg bg-primary-foreground p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Customer information</h2>
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline">Edit</Button>
                </SheetTrigger>
                <EditUser
                  user={user}
                  onSaved={(updatedUser) =>
                    setDetail((current) =>
                      current ? { ...current, user: { ...user, ...updatedUser } } : current
                    )
                  }
                />
              </Sheet>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="font-medium">Email</dt>
                <dd className="text-muted-foreground">{user.email}</dd>
              </div>
              <div>
                <dt className="font-medium">Phone</dt>
                <dd className="text-muted-foreground">{user.phone || "Not provided"}</dd>
              </div>
              <div>
                <dt className="font-medium">Address</dt>
                <dd className="text-muted-foreground">
                  {[user.address, user.city].filter(Boolean).join(", ") ||
                    "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="font-medium">Joined</dt>
                <dd className="text-muted-foreground">
                  {new Date(user.createdAt).toLocaleDateString()}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="rounded-lg bg-primary-foreground p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Orders</h2>
            <p className="text-sm text-muted-foreground">
              Total spent: ${totalSpent.toFixed(2)}
            </p>
          </div>
          {orders.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              This customer has not placed any orders.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-md border border-border p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2 text-sm">
                    <span className="font-medium">{order.id}</span>
                    <span className="capitalize">{order.status}</span>
                    <span>${order.total.toFixed(2)}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                  <ul className="mt-3 space-y-1 text-sm">
                    {order.items.map((item, index) => (
                      <li key={`${order.id}-${index}`}>
                        {item.name} — {item.color}, {item.size} × {item.quantity}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default SingleUserPage;
