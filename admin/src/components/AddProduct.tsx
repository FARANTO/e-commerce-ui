"use client";

import {
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { apiRequest, notifyAdminDataChanged } from "@/lib/api";
import { useEffect, useState } from "react";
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
import { Textarea } from "./ui/textarea";
import { Checkbox } from "./ui/checkbox";
import { ScrollArea } from "./ui/scroll-area";

const colors = [
  "blue",
  "green",
  "red",
  "yellow",
  "purple",
  "orange",
  "pink",
  "brown",
  "gray",
  "black",
  "white",
] as const;

const sizes = [
  "xs",
  "s",
  "m",
  "l",
  "xl",
  "xxl",
  "34",
  "35",
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
  "46",
  "47",
  "48",
] as const;

type Category = { id: string; name: string };

const formSchema = z.object({
  name: z.string().trim().min(1, "Product name is required!"),
  shortDescription: z
    .string()
    .trim()
    .min(1, "Short description is required!")
    .max(60, "Short description must be 60 characters or fewer."),
  description: z.string().trim().min(1, "Description is required!"),
  price: z.coerce.number().positive("Price must be greater than zero."),
  categoryId: z.string().min(1, "Choose a category."),
  sizes: z.array(z.enum(sizes)).min(1, "Select at least one size."),
  colors: z.array(z.enum(colors)).min(1, "Select at least one color."),
});

const AddProduct = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState("");
  const [saved, setSaved] = useState(false);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { sizes: [], colors: [] },
  });
  const selectedColors = form.watch("colors") ?? [];

  useEffect(() => {
    apiRequest<Category[]>("/categories")
      .then(setCategories)
      .catch((error: unknown) =>
        setRequestError(
          error instanceof Error ? error.message : "Could not load categories."
        )
      );
  }, []);

  const uploadColorImage = async (color: string, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 500_000) {
      setRequestError("Choose an image smaller than 500 KB.");
      return;
    }

    try {
      const imageData = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") resolve(reader.result);
          else reject(new Error("Could not read the selected image."));
        };
        reader.onerror = () => reject(new Error("Could not read the selected image."));
        reader.readAsDataURL(file);
      });
      setImages((current) => ({ ...current, [color]: imageData }));
      setRequestError("");
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Could not read the image."
      );
    }
  };

  const submitProduct = async (data: z.infer<typeof formSchema>) => {
    setRequestError("");
    setSaved(false);
    const productImages = Object.fromEntries(
      data.colors.map((color) => [color, images[color]])
    );
    const missingColorImage = data.colors.find((color) => !images[color]);
    if (missingColorImage) {
      setRequestError(`Upload an image for the selected ${missingColorImage} color.`);
      return;
    }

    try {
      await apiRequest("/admin/products", {
        method: "POST",
        body: JSON.stringify({ ...data, images: productImages }),
      });
      form.reset({ sizes: [], colors: [] });
      setImages({});
      setSaved(true);
      notifyAdminDataChanged();
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Could not create product."
      );
    }
  };

  return (
    <SheetContent>
      <ScrollArea className="h-screen">
        <SheetHeader>
          <SheetTitle className="mb-4">Add Product</SheetTitle>
          <SheetDescription>
            Add catalog details and an image for every selected color.
          </SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form
            className="space-y-6 px-4 pb-8"
            onSubmit={form.handleSubmit(submitProduct)}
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
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="shortDescription"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Short Description</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={field.value ?? ""}
                      onChange={(event) => field.onChange(event.target.value)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {categories.length === 0 && (
                    <FormDescription>
                      Create a category before adding products.
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sizes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sizes</FormLabel>
                  <FormControl>
                    <div className="grid grid-cols-3 gap-3">
                      {sizes.map((size) => {
                        const id = `product-size-${size}`;
                        return (
                          <div className="flex items-center gap-2" key={size}>
                            <Checkbox
                              id={id}
                              checked={field.value?.includes(size)}
                              onCheckedChange={(checked) => {
                                const values = field.value ?? [];
                                field.onChange(
                                  checked
                                    ? [...values, size]
                                    : values.filter((value) => value !== size)
                                );
                              }}
                            />
                            <label htmlFor={id} className="text-xs">
                              {size}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="colors"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Colors</FormLabel>
                  <FormControl>
                    <div className="grid grid-cols-3 gap-3">
                      {colors.map((color) => {
                        const id = `product-color-${color}`;
                        return (
                          <div className="flex items-center gap-2" key={color}>
                            <Checkbox
                              id={id}
                              checked={field.value?.includes(color)}
                              onCheckedChange={(checked) => {
                                const values = field.value ?? [];
                                field.onChange(
                                  checked
                                    ? [...values, color]
                                    : values.filter((value) => value !== color)
                                );
                              }}
                            />
                            <label
                              htmlFor={id}
                              className="flex items-center gap-2 text-xs"
                            >
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: color }}
                              />
                              {color}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </FormControl>
                  {selectedColors.map((color) => (
                    <div className="mt-3 flex flex-col gap-1" key={color}>
                      <label
                        htmlFor={`product-image-${color}`}
                        className="text-xs font-medium"
                      >
                        {color} image
                      </label>
                      <Input
                        id={`product-image-${color}`}
                        type="file"
                        accept="image/*"
                        onChange={(event) =>
                          uploadColorImage(color, event.target.files?.[0])
                        }
                      />
                      {images[color] && (
                        <span className="text-xs text-green-700">
                          Image selected
                        </span>
                      )}
                    </div>
                  ))}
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
                Product created.
              </p>
            )}
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving..." : "Create Product"}
            </Button>
          </form>
        </Form>
      </ScrollArea>
    </SheetContent>
  );
};

export default AddProduct;
