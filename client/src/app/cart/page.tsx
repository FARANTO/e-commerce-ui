"use client";

import PaymentForm from "@/components/PaymentForm";
import ShippingForm from "@/components/ShippingForm";
import { apiRequest, ApiError } from "@/lib/api";
import useCartStore from "@/stores/cartStore";
import { ShippingFormInputs } from "@/types";
import { ArrowRight, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useState } from "react";

const steps = [
  {
    id: 1,
    title: "Shopping Cart",
  },
  {
    id: 2,
    title: "Shipping Address",
  },
  {
    id: 3,
    title: "Payment Method",
  },
];

const CartPageContent = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [shippingForm, setShippingForm] = useState<ShippingFormInputs>();
  const [shippingDefaults, setShippingDefaults] =
    useState<Partial<ShippingFormInputs>>();
  const [continueError, setContinueError] = useState("");
  const [isCheckingSession, setIsCheckingSession] = useState(false);

  const activeStep = parseInt(searchParams.get("step") || "1");
  const orderId = searchParams.get("orderId");

  const { cart, removeFromCart } = useCartStore();
  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );
  const discount = subtotal * 0.1;
  const shippingFee = cart.length > 0 ? 10 : 0;
  const total = subtotal - discount + shippingFee;

  const continueToShipping = async () => {
    setContinueError("");
    setIsCheckingSession(true);
    try {
      const { user } = await apiRequest<{
        user: {
          fullName: string;
          email: string;
          phone: string;
          address: string;
          city: string;
        };
      }>("/auth/me");
      setShippingDefaults({
        name: user.fullName,
        email: user.email,
        phone: user.phone,
        address: user.address,
        city: user.city,
      });
      router.push("/cart?step=2", { scroll: false });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setContinueError("Please sign in before continuing to checkout.");
      } else {
        setContinueError(
          error instanceof Error
            ? error.message
            : "Could not verify your customer account."
        );
      }
    } finally {
      setIsCheckingSession(false);
    }
  };

  if (activeStep === 4 && orderId) {
    return (
      <div className="mx-auto mt-16 max-w-xl rounded-xl border border-gray-200 p-8 text-center shadow-lg">
        <h1 className="text-2xl font-semibold">Order placed</h1>
        <p className="mt-3 text-sm text-gray-600">
          Your demo order is pending. Order reference:{" "}
          <span className="font-medium text-gray-900">{orderId}</span>
        </p>
        <p className="mt-2 text-sm text-gray-500">
          An administrator can now find this order and customer in the admin
          dashboard.
        </p>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="mt-6 rounded-lg bg-gray-800 px-5 py-2 text-sm text-white hover:bg-gray-900"
        >
          Continue shopping
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-8 items-center justify-center mt-12">
      {/* TITLE */}
      <h1 className="text-2xl font-medium">Your Shopping Cart</h1>
      {/* STEPS */}
      <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-16">
        {steps.map((step) => (
          <div
            className={`flex items-center gap-2 border-b-2 pb-4 ${
              step.id === activeStep ? "border-gray-800" : "border-gray-200"
            }`}
            key={step.id}
          >
            <div
              className={`w-6 h-6 rounded-full text-white p-4 flex items-center justify-center ${
                step.id === activeStep ? "bg-gray-800" : "bg-gray-400"
              }`}
            >
              {step.id}
            </div>
            <p
              className={`text-sm font-medium ${
                step.id === activeStep ? "text-gray-800" : "text-gray-400"
              }`}
            >
              {step.title}
            </p>
          </div>
        ))}
      </div>
      {/* STEPS & DETAILS */}
      <div className="w-full flex flex-col lg:flex-row gap-16">
        {/* STEPS */}
        <div className="w-full lg:w-7/12 shadow-lg border-1 border-gray-100 p-8 rounded-lg flex flex-col gap-8">
          {activeStep === 1 ? (
            cart.length === 0 ? (
              <p className="text-sm text-gray-500">
                Your cart is empty. Browse the store to add products.
              </p>
            ) : cart.map((item) => (
              // SINGLE CART ITEM
              <div
                className="flex items-center justify-between"
                key={item.id + item.selectedSize + item.selectedColor}
              >
                {/* IMAGE AND DETAILS */}
                <div className="flex gap-8">
                  {/* IMAGE */}
                  <div className="relative w-32 h-32 bg-gray-50 rounded-lg overflow-hidden">
                    <Image
                      src={item.images[item.selectedColor]}
                      alt={item.name}
                      fill
                      className="object-contain"
                    />
                  </div>
                  {/* ITEM DETAILS */}
                  <div className="flex flex-col justify-between">
                    <div className="flex flex-col gap-1">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-gray-500">
                        Quantity: {item.quantity}
                      </p>
                      <p className="text-xs text-gray-500">
                        Size: {item.selectedSize}
                      </p>
                      <p className="text-xs text-gray-500">
                        Color: {item.selectedColor}
                      </p>
                    </div>
                    <p className="font-medium">${item.price.toFixed(2)}</p>
                  </div>
                </div>
                {/* DELETE BUTTON */}
                <button
                  onClick={() => removeFromCart(item)}
                  className="w-8 h-8 rounded-full bg-red-100 hover:bg-red-200 transition-all duration-300 text-red-400 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))
          ) : activeStep === 2 ? (
            <ShippingForm
              setShippingForm={setShippingForm}
              defaultValues={shippingDefaults}
            />
          ) : activeStep === 3 && shippingForm ? (
            <PaymentForm shipping={shippingForm} />
          ) : (
            <p className="text-sm text-gray-500">
              Please fill in the shipping form to continue.
            </p>
          )}
        </div>
        {/* DETAILS */}
        <div className="w-full lg:w-5/12 shadow-lg border-1 border-gray-100 p-8 rounded-lg flex flex-col gap-8 h-max">
          <h2 className="font-semibold">Cart Details</h2>
          <div className="flex flex-col gap-4">
            <div className="flex justify-between text-sm">
              <p className="text-gray-500">Subtotal</p>
              <p className="font-medium">${subtotal.toFixed(2)}</p>
            </div>
            <div className="flex justify-between text-sm">
              <p className="text-gray-500">Discount(10%)</p>
              <p className="font-medium">-${discount.toFixed(2)}</p>
            </div>
            <div className="flex justify-between text-sm">
              <p className="text-gray-500">Shipping Fee</p>
              <p className="font-medium">${shippingFee.toFixed(2)}</p>
            </div>
            <hr className="border-gray-200" />
            <div className="flex justify-between">
              <p className="text-gray-800 font-semibold">Total</p>
              <p className="font-medium">${total.toFixed(2)}</p>
            </div>
          </div>
          {activeStep === 1 && (
            <>
              {continueError && (
                <p role="alert" className="text-sm text-red-600">
                  {continueError}
                </p>
              )}
              <button
                onClick={continueToShipping}
                disabled={cart.length === 0 || isCheckingSession}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-gray-800 p-2 text-white transition-all duration-300 hover:bg-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isCheckingSession ? "Checking account..." : "Continue"}
                <ArrowRight className="h-3 w-3" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const CartPage = () => (
  <Suspense fallback={<p className="mt-12 text-center text-sm text-gray-500">Loading cart...</p>}>
    <CartPageContent />
  </Suspense>
);

export default CartPage;