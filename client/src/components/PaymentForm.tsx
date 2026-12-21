"use client";

import { apiRequest, ApiError } from "@/lib/api";
import useCartStore from "@/stores/cartStore";
import { ShippingFormInputs } from "@/types";
import { ArrowRight, ShoppingCart } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

type PaymentFormProps = {
  shipping: ShippingFormInputs;
};

const PaymentForm = ({ shipping }: PaymentFormProps) => {
  const router = useRouter();
  const cart = useCartStore((state) => state.cart);
  const clearCart = useCartStore((state) => state.clearCart);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const placeOrder = async () => {
    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      const { order } = await apiRequest<{ order: { id: string } }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          shipping,
          items: cart.map((item) => ({
            productId: String(item.id),
            size: item.selectedSize,
            color: item.selectedColor,
            quantity: item.quantity,
          })),
        }),
      });
      clearCart();
      router.push(`/cart?step=4&orderId=${encodeURIComponent(order.id)}`);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        router.push("/login?mode=login&returnTo=checkout");
        return;
      }
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not place your order."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-medium">Demo payment</h2>
        <p className="mt-1 text-sm text-gray-500">
          This project has no payment provider connected. Place a test order
          without entering card details; the order will be marked pending.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Image
          src="/klarna.png"
          alt="Klarna payment option preview"
          width={50}
          height={25}
          className="rounded-md"
        />
        <Image
          src="/cards.png"
          alt="Cards payment option preview"
          width={50}
          height={25}
          className="rounded-md"
        />
        <Image
          src="/stripe.png"
          alt="Stripe payment option preview"
          width={50}
          height={25}
          className="rounded-md"
        />
      </div>
      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={placeOrder}
        disabled={isSubmitting}
        className="w-full cursor-pointer rounded-lg bg-gray-800 p-2 text-white transition-all duration-300 hover:bg-gray-900 disabled:cursor-wait disabled:opacity-60"
      >
        {isSubmitting ? "Placing order..." : "Place test order"}
        {isSubmitting ? (
          <ShoppingCart className="ml-2 inline h-3 w-3" />
        ) : (
          <ArrowRight className="ml-2 inline h-3 w-3" />
        )}
      </button>
    </div>
  );
};

export default PaymentForm;
