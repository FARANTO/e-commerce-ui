"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest } from "@/lib/api";

const authSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

type AuthInputs = z.infer<typeof authSchema>;

type AuthMode = "create" | "login";
type AuthResponse = {
  user: {
    role: "customer" | "admin";
  };
};

const LoginPage = () => {
  const [mode, setMode] = useState<AuthMode>("create");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AuthInputs>({
    resolver: zodResolver(authSchema),
  });

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "login") {
      setMode("login");
    }
  }, []);

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setMessage("");
    reset();
  };

  const onSubmit = async (data: AuthInputs) => {
    const email = data.email.trim().toLowerCase();
    setIsSubmitting(true);
    setMessage("");

    try {
      const { user } = await apiRequest<AuthResponse>(
        mode === "create" ? "/auth/register" : "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password: data.password }),
        }
      );

      if (user.role === "admin" || mode === "create") {
        window.location.assign("/profile");
        return;
      }

      const returnToCheckout =
        new URLSearchParams(window.location.search).get("returnTo") ===
        "checkout";
      window.location.assign(returnToCheckout ? "/cart?step=2" : "/");
    } catch (requestError) {
      setMessage(
        requestError instanceof Error
          ? requestError.message
          : "Could not authenticate your account."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-180px)] items-center justify-center py-12">
      <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl sm:p-8">
        <Link
          href="/"
          className="mb-8 inline-block text-sm font-medium text-gray-500 hover:text-gray-900"
        >
          Back to store
        </Link>

        <div className="mb-8 grid grid-cols-2 rounded-lg bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => changeMode("create")}
            className={`rounded-md px-4 py-2.5 text-sm font-medium transition ${
              mode === "create"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Create an account
          </button>
          <button
            type="button"
            onClick={() => changeMode("login")}
            className={`rounded-md px-4 py-2.5 text-sm font-medium transition ${
              mode === "login"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Log in
          </button>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-900">
            {mode === "create" ? "Create an account" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {mode === "create"
              ? "Enter your email and password to get started."
              : "Enter your email and password to continue."}
          </p>
        </div>

        <form
          className="flex flex-col gap-5"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="flex flex-col gap-2">
            <label
              htmlFor="email"
              className="text-sm font-medium text-gray-700"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="h-12 rounded-lg border border-gray-300 px-4 text-sm outline-none transition focus:border-gray-800 focus:ring-2 focus:ring-gray-200"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-red-500">{errors.email.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="password"
              className="text-sm font-medium text-gray-700"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete={
                mode === "create" ? "new-password" : "current-password"
              }
              placeholder="Enter at least 8 characters"
              className="h-12 rounded-lg border border-gray-300 px-4 text-sm outline-none transition focus:border-gray-800 focus:ring-2 focus:ring-gray-200"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-red-500">{errors.password.message}</p>
            )}
          </div>

          {message && (
            <p
              role="status"
              className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 h-12 rounded-lg bg-gray-800 text-sm font-medium text-white shadow-md transition hover:bg-gray-900"
          >
            {isSubmitting
              ? "Please wait..."
              : mode === "create"
                ? "Create account"
                : "Log in"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-gray-500">
          Passwords are securely checked by the backend. Create an account to
          register as a customer.
        </p>
      </section>
    </main>
  );
};

export default LoginPage;
