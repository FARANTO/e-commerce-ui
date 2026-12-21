import { hashPassword } from "./auth.js";
import { prisma } from "./prisma.js";
import type { Category, Product } from "./types.js";

const now = Date.now();
const daysAgo = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString();

export const categories: Category[] = [
  { id: "cat-t-shirts", name: "T-shirts", slug: "t-shirts", active: true, createdAt: daysAgo(90) },
  { id: "cat-shoes", name: "Shoes", slug: "shoes", active: true, createdAt: daysAgo(90) },
  { id: "cat-accessories", name: "Accessories", slug: "accessories", active: true, createdAt: daysAgo(90) },
  { id: "cat-bags", name: "Bags", slug: "bags", active: true, createdAt: daysAgo(90) },
  { id: "cat-dresses", name: "Dresses", slug: "dresses", active: true, createdAt: daysAgo(90) },
  { id: "cat-jackets", name: "Jackets", slug: "jackets", active: true, createdAt: daysAgo(90) },
  { id: "cat-gloves", name: "Gloves", slug: "gloves", active: true, createdAt: daysAgo(90) },
];

const productSeed: Omit<Product, "stockByVariant">[] = [
  {
    id: "1",
    name: "Adidas CoreFit T-Shirt",
    shortDescription: "A comfortable everyday performance T-shirt.",
    description: "A lightweight, comfortable performance T-shirt for everyday wear.",
    price: 39.9,
    categoryId: "cat-t-shirts",
    categorySlug: "t-shirts",
    sizes: ["s", "m", "l", "xl", "xxl"],
    colors: ["gray", "purple", "green"],
    images: { gray: "/products/1g.png", purple: "/products/1p.png", green: "/products/1gr.png" },
    active: true,
    createdAt: daysAgo(8),
  },
  {
    id: "2",
    name: "Puma Ultra Warm Zip",
    shortDescription: "A warm zip-up layer for cooler days.",
    description: "A versatile zip-up layer designed for warmth and comfort.",
    price: 59.9,
    categoryId: "cat-jackets",
    categorySlug: "jackets",
    sizes: ["s", "m", "l", "xl"],
    colors: ["gray", "green"],
    images: { gray: "/products/2g.png", green: "/products/2gr.png" },
    active: true,
    createdAt: daysAgo(20),
  },
  {
    id: "3",
    name: "Nike Air Essentials Pullover",
    shortDescription: "A soft pullover for daily comfort.",
    description: "A comfortable pullover with a clean everyday style.",
    price: 69.9,
    categoryId: "cat-jackets",
    categorySlug: "jackets",
    sizes: ["s", "m", "l"],
    colors: ["green", "blue", "black"],
    images: { green: "/products/3gr.png", blue: "/products/3b.png", black: "/products/3bl.png" },
    active: true,
    createdAt: daysAgo(35),
  },
  {
    id: "4",
    name: "Nike Dri Flex T-Shirt",
    shortDescription: "A breathable T-shirt for active days.",
    description: "A breathable, flexible T-shirt designed for movement.",
    price: 29.9,
    categoryId: "cat-t-shirts",
    categorySlug: "t-shirts",
    sizes: ["s", "m", "l"],
    colors: ["white", "pink"],
    images: { white: "/products/4w.png", pink: "/products/4p.png" },
    active: true,
    createdAt: daysAgo(4),
  },
  {
    id: "5",
    name: "Under Armour StormFleece",
    shortDescription: "A fleece layer built for colder weather.",
    description: "A warm fleece layer for comfortable outdoor wear.",
    price: 49.9,
    categoryId: "cat-jackets",
    categorySlug: "jackets",
    sizes: ["s", "m", "l"],
    colors: ["red", "orange", "black"],
    images: { red: "/products/5r.png", orange: "/products/5o.png", black: "/products/5bl.png" },
    active: true,
    createdAt: daysAgo(15),
  },
  {
    id: "6",
    name: "Nike Air Max 270",
    shortDescription: "A lightweight shoe with everyday cushioning.",
    description: "A cushioned everyday shoe with a supportive fit.",
    price: 59.9,
    categoryId: "cat-shoes",
    categorySlug: "shoes",
    sizes: ["40", "42", "43", "44"],
    colors: ["gray", "white"],
    images: { gray: "/products/6g.png", white: "/products/6w.png" },
    active: true,
    createdAt: daysAgo(28),
  },
  {
    id: "7",
    name: "Nike Ultraboost Pulse",
    shortDescription: "A responsive running shoe for daily miles.",
    description: "A supportive running shoe with responsive cushioning.",
    price: 69.9,
    categoryId: "cat-shoes",
    categorySlug: "shoes",
    sizes: ["40", "42", "43"],
    colors: ["gray", "pink"],
    images: { gray: "/products/7g.png", pink: "/products/7p.png" },
    active: true,
    createdAt: daysAgo(12),
  },
  {
    id: "8",
    name: "Levi's Classic Denim",
    shortDescription: "Classic denim with a timeless fit.",
    description: "A versatile denim piece made for everyday styling.",
    price: 59.9,
    categoryId: "cat-t-shirts",
    categorySlug: "t-shirts",
    sizes: ["s", "m", "l"],
    colors: ["blue", "green"],
    images: { blue: "/products/8b.png", green: "/products/8gr.png" },
    active: true,
    createdAt: daysAgo(50),
  },
];

export const seedDatabase = async (): Promise<void> => {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      create: {
        ...category,
        createdAt: new Date(category.createdAt),
      },
      update: {},
    });
  }

  for (const product of productSeed) {
    const existingProduct = await prisma.product.findUnique({
      where: { id: product.id },
    });
    if (existingProduct) continue;

    await prisma.product.create({
      data: {
        id: product.id,
        name: product.name,
        shortDescription: product.shortDescription,
        description: product.description,
        price: product.price,
        active: product.active,
        createdAt: new Date(product.createdAt),
        category: { connect: { slug: product.categorySlug } },
        variants: {
          create: product.sizes.flatMap((size) =>
            product.colors.map((color) => ({ size, color, stock: 20 }))
          ),
        },
        images: {
          create: Object.entries(product.images).map(([color, url]) => ({
            color,
            url,
          })),
        },
      },
    });
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email && !password) return;
  if (!email || !password) {
    throw new Error("Set both ADMIN_EMAIL and ADMIN_PASSWORD to configure the admin account.");
  }
  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must contain at least 8 characters.");
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    if (existingUser.role !== "admin") {
      throw new Error("ADMIN_EMAIL is already assigned to a customer account.");
    }
    await prisma.user.update({
      where: { id: existingUser.id },
      data: { passwordHash: await hashPassword(password) },
    });
    return;
  }

  await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      role: "admin",
      status: "active",
      fullName: "Store Administrator",
      avatar: "/users/1.png",
    },
  });
};
