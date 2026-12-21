"use client";

import { apiRequest, ApiError } from "@/lib/api";
import { useEffect, useState } from "react";

type SessionResponse = {
  user: {
    role: "customer" | "admin";
  };
};

const RequireAdmin = ({ children }: { children: React.ReactNode }) => {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<SessionResponse>("/auth/me")
      .then(({ user }) => {
        if (user.role === "admin") {
          setIsAuthorized(true);
          return;
        }
        window.location.replace(
          `${process.env.NEXT_PUBLIC_STORE_URL ?? "http://localhost:3000"}/login?mode=login`
        );
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof ApiError && requestError.status === 401) {
          window.location.replace(
            `${process.env.NEXT_PUBLIC_STORE_URL ?? "http://localhost:3000"}/login?mode=login`
          );
          return;
        }
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not verify administrator access."
        );
      });
  }, []);

  if (error) {
    return (
      <div role="alert" className="m-8 rounded-md bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }
  if (!isAuthorized) {
    return <p className="m-8 text-sm text-muted-foreground">Verifying administrator access...</p>;
  }
  return children;
};

export default RequireAdmin;
