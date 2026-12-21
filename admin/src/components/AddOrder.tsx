"use client";

import {
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "./ui/button";
import { apiRequest, notifyAdminDataChanged } from "@/lib/api";
import { useEffect, useState } from "react";

const formSchema = z.object({
  amount: z.coerce.number().positive({ message: "Enter an amount greater than 0." }),
  userId: z.string().min(1, { message: "Choose a customer." }),
  status: z.enum(["pending", "processing", "success", "failed"]),
});

type Customer = { id: string; fullName: string; email: string };

const AddOrder = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [requestError, setRequestError] = useState("");
  const [saved, setSaved] = useState(false);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { status: "pending" },
  });

  useEffect(() => {
    apiRequest<Customer[]>("/admin/users")
      .then(setCustomers)
      .catch((error: unknown) =>
        setRequestError(
          error instanceof Error ? error.message : "Could not load customers."
        )
      );
  }, []);

  const submitOrder = async (data: z.infer<typeof formSchema>) => {
    setRequestError("");
    setSaved(false);
    try {
      await apiRequest("/admin/orders", {
        method: "POST",
        body: JSON.stringify(data),
      });
      form.reset({ status: "pending" });
      setSaved(true);
      notifyAdminDataChanged();
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Could not record order."
      );
    }
  };

  return (
    <SheetContent>
      <SheetHeader>
        <SheetTitle className="mb-4">Add Order</SheetTitle>
        <SheetDescription asChild>
          <Form {...form}>
            <form className="space-y-8" onSubmit={form.handleSubmit(submitOrder)}>
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={field.value ?? ""}
                        onChange={(event) => field.onChange(event.target.value)}
                      />
                    </FormControl>
                    <FormDescription>
                      Enter the amount of the order.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="userId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a customer" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id}>
                            {customer.fullName || customer.email} ({customer.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>Select the customer for this order.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="processing">Processing</SelectItem>
                          <SelectItem value="success">Success</SelectItem>
                          <SelectItem value="failed">Failed</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription>
                      Enter the status of the order.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <p className="text-xs text-muted-foreground">
                Records a manually entered order total; it does not charge a payment method.
              </p>
              {requestError && (
                <p role="alert" className="text-sm text-red-600">
                  {requestError}
                </p>
              )}
              {saved && (
                <p role="status" className="text-sm text-green-700">
                  Order recorded.
                </p>
              )}
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Saving..." : "Record Order"}
              </Button>
            </form>
          </Form>
        </SheetDescription>
      </SheetHeader>
    </SheetContent>
  );
};

export default AddOrder;
