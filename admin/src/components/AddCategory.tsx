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
import { Button } from "./ui/button";
import { apiRequest, notifyAdminDataChanged } from "@/lib/api";
import { useState } from "react";

const formSchema = z.object({
  name: z.string().min(1, { message: "Name is Required!" }),
});

const AddCategory = () => {
  const [requestError, setRequestError] = useState("");
  const [saved, setSaved] = useState(false);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  });

  const submitCategory = async (data: z.infer<typeof formSchema>) => {
    setRequestError("");
    setSaved(false);
    try {
      await apiRequest("/admin/categories", {
        method: "POST",
        body: JSON.stringify(data),
      });
      form.reset();
      setSaved(true);
      notifyAdminDataChanged();
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Could not create category."
      );
    }
  };

  return (
    <SheetContent>
      <SheetHeader>
        <SheetTitle className="mb-4">Add Category</SheetTitle>
        <SheetDescription asChild>
          <Form {...form}>
            <form
              className="space-y-8"
              onSubmit={form.handleSubmit(submitCategory)}
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormDescription>Enter category name.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {requestError && (
                <p role="alert" className="text-sm text-red-600">
                  {requestError}
                </p>
              )}
              {saved && (
                <p role="status" className="text-sm text-green-700">
                  Category created.
                </p>
              )}
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Saving..." : "Create Category"}
              </Button>
            </form>
          </Form>
        </SheetDescription>
      </SheetHeader>
    </SheetContent>
  );
};

export default AddCategory;
