import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
  type ErrorRequestHandler,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import { Prisma, type Prisma as PrismaTypes } from "@prisma/client";
import { z } from "zod";
import {
  createSession,
  destroySession,
  getSessionUserId,
  hashPassword,
  verifyPassword,
} from "./auth.js";
import { prisma } from "./prisma.js";
import { seedDatabase } from "./store.js";
import {
  variantKey,
  type Order,
  type Payment,
  type Product,
  type PublicUser,
  type User,
} from "./types.js";

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

const app = express();
const port = Number(process.env.PORT ?? 4000);
const allowedOrigins = new Set(
  [
    ...(process.env.CLIENT_ORIGIN ?? "http://localhost:3000").split(","),
    ...(process.env.ADMIN_ORIGIN ?? "http://localhost:3001").split(","),
  ]
    .map((origin) => origin.trim())
    .filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS."));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "8mb" }));
app.use(cookieParser());

const productInclude = {
  category: true,
  variants: true,
  images: true,
} as const satisfies PrismaTypes.ProductInclude;
type DbProduct = PrismaTypes.ProductGetPayload<{
  include: typeof productInclude;
}>;
type DbOrder = PrismaTypes.OrderGetPayload<{ include: { items: true } }>;

const mapUser = (user: Prisma.UserGetPayload<object>): User => ({
  ...user,
  createdAt: user.createdAt.toISOString(),
});

const publicUser = (user: User): PublicUser => {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
};

const mapProduct = (product: DbProduct): Product => {
  const stockByVariant = Object.fromEntries(
    product.variants.map((variant) => [
      variantKey(variant.size, variant.color),
      variant.stock,
    ])
  );
  return {
    id: product.id,
    name: product.name,
    shortDescription: product.shortDescription,
    description: product.description,
    price: Number(product.price),
    categoryId: product.categoryId,
    categorySlug: product.category.slug,
    sizes: [...new Set(product.variants.map((variant) => variant.size))],
    colors: [...new Set(product.variants.map((variant) => variant.color))],
    images: Object.fromEntries(
      product.images.map((image) => [image.color, image.url])
    ),
    stockByVariant,
    active: product.active,
    createdAt: product.createdAt.toISOString(),
  };
};

const mapOrder = (order: DbOrder): Order => ({
  id: order.id,
  userId: order.userId,
  customerName: order.customerName,
  customerEmail: order.customerEmail,
  items: order.items.map((item) => ({
    productId: item.productId,
    name: item.name,
    price: Number(item.price),
    image: item.image,
    size: item.size,
    color: item.color,
    quantity: item.quantity,
    lineTotal: Number(item.lineTotal),
  })),
  shipping: {
    name: order.shippingName,
    email: order.shippingEmail,
    phone: order.shippingPhone,
    address: order.shippingAddress,
    city: order.shippingCity,
  },
  subtotal: Number(order.subtotal),
  discount: Number(order.discount),
  shippingFee: Number(order.shippingFee),
  total: Number(order.total),
  status: order.status,
  createdAt: order.createdAt.toISOString(),
  updatedAt: order.updatedAt.toISOString(),
});

const mapPayment = (
  payment: Prisma.PaymentGetPayload<object>
): Payment => ({
  id: payment.id,
  orderId: payment.orderId,
  userId: payment.userId,
  fullName: payment.fullName,
  email: payment.email,
  amount: Number(payment.amount),
  status: payment.status,
  createdAt: payment.createdAt.toISOString(),
});

class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

const sendValidationError = (response: Response, error: z.ZodError) => {
  response.status(400).json({
    error: "Validation failed.",
    details: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  });
};

const parseBody = <Schema extends z.ZodType>(
  schema: Schema,
  request: Request,
  response: Response
): z.output<Schema> | undefined => {
  const result = schema.safeParse(request.body);
  if (!result.success) {
    sendValidationError(response, result.error);
    return undefined;
  }
  return result.data;
};

const authenticate: RequestHandler = async (request, response, next) => {
  try {
    const userId = await getSessionUserId(request);
    const record = userId
      ? await prisma.user.findUnique({ where: { id: userId } })
      : null;
    if (!record || record.status !== "active") {
      response.status(401).json({ error: "Authentication required." });
      return;
    }
    request.user = mapUser(record);
    next();
  } catch (error) {
    next(error);
  }
};

const requireAdmin: RequestHandler = (request, response, next) => {
  if (request.user?.role !== "admin") {
    response.status(403).json({ error: "Administrator access is required." });
    return;
  }
  next();
};

const emailSchema = z.email().transform((value) => value.trim().toLowerCase());
const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
});
const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
const categorySchema = z.object({
  name: z.string().trim().min(1).max(80),
});
const productSchema = z.object({
  name: z.string().trim().min(1).max(120),
  shortDescription: z.string().trim().min(1).max(300),
  description: z.string().trim().min(1).max(5000),
  price: z.number().finite().positive(),
  categoryId: z.string().min(1),
  sizes: z.array(z.string().trim().min(1)).min(1),
  colors: z.array(z.string().trim().min(1)).min(1),
  images: z.record(z.string(), z.string().min(1)),
  stock: z.number().int().min(0).default(20),
});
const productUpdateSchema = productSchema.partial();
const userCreateSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128).optional(),
  fullName: z.string().trim().min(1).max(100),
  phone: z.string().max(40).optional().default(""),
  address: z.string().max(200).optional().default(""),
  city: z.string().max(100).optional().default(""),
});
const userUpdateSchema = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  email: emailSchema.optional(),
  phone: z.string().max(40).optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});
const profileUpdateSchema = z
  .object({
    fullName: z.string().trim().min(1).max(100).optional(),
    email: emailSchema.optional(),
    phone: z.string().max(40).optional(),
    address: z.string().max(200).optional(),
    city: z.string().max(100).optional(),
    avatar: z
      .string()
      .max(1_500_000)
      .regex(
        /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/,
        "Choose a valid PNG, JPEG, or WebP image."
      )
      .optional(),
    currentPassword: z.string().min(1).max(128).optional(),
    newPassword: z.string().min(8).max(128).optional(),
  })
  .superRefine((profile, context) => {
    if (Boolean(profile.currentPassword) !== Boolean(profile.newPassword)) {
      context.addIssue({
        code: "custom",
        path: profile.currentPassword ? ["newPassword"] : ["currentPassword"],
        message: "Enter both your current and new password to change it.",
      });
    }
  });
const checkoutSchema = z.object({
  shipping: z.object({
    name: z.string().trim().min(1).max(100),
    email: emailSchema,
    phone: z.string().trim().min(7).max(20),
    address: z.string().trim().min(1).max(200),
    city: z.string().trim().min(1).max(100),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        size: z.string().min(1),
        color: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});
const orderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ]),
});
const manualOrderSchema = z.object({
  userId: z.string().min(1),
  amount: z.number().finite().positive(),
  status: z.enum(["pending", "processing", "success", "failed"]),
});
const slugify = (value: string) =>
  value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const roundMoney = (value: number) => Math.round(value * 100) / 100;
const queryValue = (value: unknown) =>
  typeof value === "string" ? value : undefined;
const pathId = (request: Request) => {
  const id = request.params.id;
  return typeof id === "string" ? id : id?.[0];
};

app.get("/api/health", async (_request, response) => {
  await prisma.$queryRaw`SELECT 1`;
  response.json({ status: "ok", storage: "mysql" });
});

app.post("/api/auth/register", async (request, response, next) => {
  const input = parseBody(registerSchema, request, response);
  if (!input) return;
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await hashPassword(input.password),
        avatar: "/users/1.png",
      },
    });
    const mappedUser = mapUser(user);
    await createSession(user.id, response);
    response.status(201).json({ user: publicUser(mappedUser) });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      response.status(409).json({ error: "This email is already registered." });
      return;
    }
    next(error);
  }
});

app.post("/api/auth/login", async (request, response) => {
  const input = parseBody(loginSchema, request, response);
  if (!input) return;
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });
  const passwordMatches =
    user?.passwordHash &&
    (await verifyPassword(input.password, user.passwordHash));
  if (!user || !passwordMatches || user.status !== "active") {
    response.status(401).json({ error: "Incorrect email or password." });
    return;
  }
  await createSession(user.id, response);
  response.json({ user: publicUser(mapUser(user)) });
});

app.get("/api/auth/me", authenticate, (request, response) => {
  response.json({ user: publicUser(request.user!) });
});

app.post("/api/auth/logout", async (request, response) => {
  await destroySession(request, response);
  response.status(204).end();
});

app.patch("/api/profile", authenticate, async (request, response, next) => {
  const input = parseBody(profileUpdateSchema, request, response);
  if (!input) return;

  const user = request.user!;
  if (input.currentPassword && input.newPassword) {
    if (
      !user.passwordHash ||
      !(await verifyPassword(input.currentPassword, user.passwordHash))
    ) {
      response.status(400).json({ error: "Current password is incorrect." });
      return;
    }
  }

  const { currentPassword: _currentPassword, newPassword, ...profile } = input;
  try {
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...profile,
        ...(newPassword ? { passwordHash: await hashPassword(newPassword) } : {}),
      },
    });
    response.json({ user: publicUser(mapUser(updatedUser)) });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      response.status(409).json({ error: "This email is already registered." });
      return;
    }
    next(error);
  }
});

app.get("/api/categories", async (_request, response) => {
  const records = await prisma.category.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });
  response.json(
    records.map((category) => ({
      ...category,
      createdAt: category.createdAt.toISOString(),
    }))
  );
});

app.get("/api/products", async (request, response) => {
  const category = queryValue(request.query.category);
  const search = queryValue(request.query.search)?.trim();
  const sort = queryValue(request.query.sort) ?? "newest";
  const records = await prisma.product.findMany({
    where: {
      active: true,
      ...(category && category !== "all"
        ? { category: { slug: category, active: true } }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { shortDescription: { contains: search } },
              { description: { contains: search } },
            ],
          }
        : {}),
    },
    include: productInclude,
    orderBy:
      sort === "oldest"
        ? { createdAt: "asc" }
        : sort === "asc"
          ? { price: "asc" }
          : sort === "desc"
            ? { price: "desc" }
            : { createdAt: "desc" },
  });
  response.json(records.map(mapProduct));
});

app.get("/api/products/:id", async (request, response) => {
  const id = pathId(request);
  if (!id) {
    response.status(404).json({ error: "Product not found." });
    return;
  }
  const product = await prisma.product.findFirst({
    where: { id, active: true },
    include: productInclude,
  });
  if (!product) {
    response.status(404).json({ error: "Product not found." });
    return;
  }
  response.json(mapProduct(product));
});

app.post(
  "/api/orders",
  authenticate,
  async (request, response) => {
    const input = parseBody(checkoutSchema, request, response);
    if (!input) return;
    const user = request.user!;
    const consolidatedItems = new Map<
      string,
      (typeof input.items)[number]
    >();
    for (const item of input.items) {
      const key = JSON.stringify([
        item.productId,
        item.size.toLowerCase(),
        item.color.toLowerCase(),
      ]);
      const existing = consolidatedItems.get(key);
      const quantity = (existing?.quantity ?? 0) + item.quantity;
      if (quantity > 50) {
        response.status(400).json({
          error: "A variant quantity cannot exceed 50.",
        });
        return;
      }
      consolidatedItems.set(key, { ...item, quantity });
    }

    try {
      const order = await prisma.$transaction(async (transaction) => {
        const productIds = [
          ...new Set(
            [...consolidatedItems.values()].map((item) => item.productId)
          ),
        ];
        const productRecords = await transaction.product.findMany({
          where: { id: { in: productIds }, active: true },
          include: productInclude,
        });
        const productsById = new Map(
          productRecords.map((product) => [product.id, product])
        );
        const orderItems: Array<{
          productId: string;
          variantId: string;
          name: string;
          price: number;
          image: string;
          size: string;
          color: string;
          quantity: number;
          lineTotal: number;
        }> = [];

        for (const item of consolidatedItems.values()) {
          const product = productsById.get(item.productId);
          const variant = product?.variants.find(
            (candidate) =>
              candidate.size.toLowerCase() === item.size.toLowerCase() &&
              candidate.color.toLowerCase() === item.color.toLowerCase()
          );
          const image = product?.images.find(
            (candidate) =>
              candidate.color.toLowerCase() === item.color.toLowerCase()
          )?.url;
          if (!product || !variant || !image) {
            throw new HttpError(
              400,
              `The selected variant for product ${item.productId} is unavailable.`
            );
          }
          const inventory = await transaction.productVariant.updateMany({
            where: { id: variant.id, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (inventory.count !== 1) {
            throw new HttpError(
              409,
              `${product.name} does not have enough stock for the requested quantity.`
            );
          }
          const price = Number(product.price);
          orderItems.push({
            productId: product.id,
            variantId: variant.id,
            name: product.name,
            price,
            image,
            size: variant.size,
            color: variant.color,
            quantity: item.quantity,
            lineTotal: roundMoney(price * item.quantity),
          });
        }

        const subtotal = roundMoney(
          orderItems.reduce((sum, item) => sum + item.lineTotal, 0)
        );
        const discount = roundMoney(subtotal * 0.1);
        const shippingFee = 10;
        const total = roundMoney(subtotal - discount + shippingFee);
        return transaction.order.create({
          data: {
            userId: user.id,
            customerName: input.shipping.name,
            customerEmail: user.email,
            shippingName: input.shipping.name,
            shippingEmail: input.shipping.email,
            shippingPhone: input.shipping.phone,
            shippingAddress: input.shipping.address,
            shippingCity: input.shipping.city,
            subtotal,
            discount,
            shippingFee,
            total,
            status: "pending",
            items: { create: orderItems },
            payments: {
              create: {
                userId: user.id,
                fullName: input.shipping.name,
                email: user.email,
                amount: total,
                status: "pending",
                provider: "demo",
              },
            },
          },
          include: { items: true },
        });
      });
      response.status(201).json({ order: mapOrder(order) });
    } catch (error) {
      if (error instanceof HttpError) {
        response.status(error.status).json({ error: error.message });
        return;
      }
      throw error;
    }
  }
);

app.get(
  "/api/orders/mine",
  authenticate,
  async (request, response) => {
    const records = await prisma.order.findMany({
      where: { userId: request.user!.id },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    response.json(records.map(mapOrder));
  }
);

app.post(
  "/api/orders/:id/cancel",
  authenticate,
  async (request, response) => {
    const id = pathId(request);
    if (!id) {
      response.status(404).json({ error: "Order not found." });
      return;
    }

    try {
      const order = await prisma.$transaction(async (transaction) => {
        const existing = await transaction.order.findFirst({
          where: { id, userId: request.user!.id },
          select: { id: true, status: true },
        });
        if (!existing) throw new HttpError(404, "Order not found.");
        if (
          existing.status !== "pending" &&
          existing.status !== "processing"
        ) {
          throw new HttpError(
            409,
            "Only pending or processing orders can be cancelled."
          );
        }

        const cancellation = await transaction.order.updateMany({
          where: {
            id,
            userId: request.user!.id,
            status: { in: ["pending", "processing"] },
          },
          data: { status: "cancelled" },
        });
        if (cancellation.count !== 1) {
          throw new HttpError(
            409,
            "The order status changed. Refresh your orders and try again."
          );
        }

        const orderItems = await transaction.orderItem.findMany({
          where: { orderId: id },
          select: { variantId: true, quantity: true },
        });
        const quantitiesByVariant = new Map<string, number>();
        for (const item of orderItems) {
          if (item.variantId) {
            quantitiesByVariant.set(
              item.variantId,
              (quantitiesByVariant.get(item.variantId) ?? 0) + item.quantity
            );
          }
        }
        for (const [variantId, quantity] of quantitiesByVariant) {
          await transaction.productVariant.updateMany({
            where: { id: variantId },
            data: { stock: { increment: quantity } },
          });
        }

        return transaction.order.findUniqueOrThrow({
          where: { id },
          include: { items: true },
        });
      });
      response.json({ order: mapOrder(order) });
    } catch (error) {
      if (error instanceof HttpError) {
        response.status(error.status).json({ error: error.message });
        return;
      }
      throw error;
    }
  }
);

app.post(
  "/api/admin/categories",
  authenticate,
  requireAdmin,
  async (request, response, next) => {
    const input = parseBody(categorySchema, request, response);
    if (!input) return;
    const slug = slugify(input.name);
    if (!slug) {
      response.status(400).json({
        error: "Category name must contain letters or numbers.",
      });
      return;
    }
    try {
      const category = await prisma.category.create({
        data: { name: input.name, slug },
      });
      response.status(201).json({
        ...category,
        createdAt: category.createdAt.toISOString(),
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        response.status(409).json({
          error: "A category with this name already exists.",
        });
        return;
      }
      next(error);
    }
  }
);

app.get(
  "/api/admin/categories",
  authenticate,
  requireAdmin,
  async (_request, response) => {
    const records = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });
    response.json(
      records.map((category) => ({
        ...category,
        createdAt: category.createdAt.toISOString(),
      }))
    );
  }
);

app.get(
  "/api/admin/products",
  authenticate,
  requireAdmin,
  async (_request, response) => {
    const records = await prisma.product.findMany({
      include: productInclude,
      orderBy: { createdAt: "desc" },
    });
    response.json(records.map(mapProduct));
  }
);

app.post(
  "/api/admin/products",
  authenticate,
  requireAdmin,
  async (request, response) => {
    const input = parseBody(productSchema, request, response);
    if (!input) return;
    const category = await prisma.category.findFirst({
      where: { id: input.categoryId, active: true },
    });
    if (!category) {
      response.status(400).json({ error: "Choose an active product category." });
      return;
    }
    const missingImage = input.colors.find((color) => !input.images[color]);
    if (missingImage) {
      response.status(400).json({
        error: `An image is required for ${missingImage}.`,
      });
      return;
    }
    const record = await prisma.product.create({
      data: {
        name: input.name,
        shortDescription: input.shortDescription,
        description: input.description,
        price: input.price,
        categoryId: category.id,
        variants: {
          create: input.sizes.flatMap((size) =>
            input.colors.map((color) => ({
              size,
              color,
              stock: input.stock,
            }))
          ),
        },
        images: {
          create: Object.entries(input.images)
            .filter(([color]) => input.colors.includes(color))
            .map(([color, url]) => ({ color, url })),
        },
      },
      include: productInclude,
    });
    response.status(201).json(mapProduct(record));
  }
);

app.patch(
  "/api/admin/products/:id",
  authenticate,
  requireAdmin,
  async (request, response) => {
    const input = parseBody(productUpdateSchema, request, response);
    if (!input) return;
    const id = pathId(request);
    if (!id) {
      response.status(404).json({ error: "Product not found." });
      return;
    }
    const current = await prisma.product.findUnique({
      where: { id },
      include: productInclude,
    });
    if (!current) {
      response.status(404).json({ error: "Product not found." });
      return;
    }
    if (input.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: input.categoryId, active: true },
      });
      if (!category) {
        response.status(400).json({ error: "Choose an active product category." });
        return;
      }
    }

    const sizes =
      input.sizes ?? [...new Set(current.variants.map((variant) => variant.size))];
    const colors =
      input.colors ?? [...new Set(current.variants.map((variant) => variant.color))];
    const images: Array<[string, string]> = input.images
      ? Object.entries(input.images).filter(([color]) => colors.includes(color))
      : current.images.map((image) => [image.color, image.url]);
    const missingImage = colors.find(
      (color) => !images.some(([imageColor]) => imageColor === color)
    );
    if (missingImage) {
      response.status(400).json({
        error: `An image is required for ${missingImage}.`,
      });
      return;
    }

    const productData: Prisma.ProductUpdateInput = {};
    if (input.name !== undefined) productData.name = input.name;
    if (input.shortDescription !== undefined) {
      productData.shortDescription = input.shortDescription;
    }
    if (input.description !== undefined) productData.description = input.description;
    if (input.price !== undefined) productData.price = input.price;
    if (input.categoryId !== undefined) {
      productData.category = { connect: { id: input.categoryId } };
    }

    await prisma.$transaction(async (transaction) => {
      await transaction.product.update({
        where: { id: current.id },
        data: productData,
      });

      const existingVariants = await transaction.productVariant.findMany({
        where: { productId: current.id },
      });
      const existingByKey = new Map(
        existingVariants.map((variant) => [
          variantKey(variant.size, variant.color),
          variant,
        ])
      );
      const desiredKeys = new Set<string>();
      for (const size of sizes) {
        for (const color of colors) {
          const key = variantKey(size, color);
          desiredKeys.add(key);
          const existing = existingByKey.get(key);
          if (existing) {
            if (input.stock !== undefined) {
              await transaction.productVariant.update({
                where: { id: existing.id },
                data: { stock: input.stock },
              });
            }
          } else {
            await transaction.productVariant.create({
              data: {
                productId: current.id,
                size,
                color,
                stock: input.stock ?? 20,
              },
            });
          }
        }
      }

      const removedVariantIds = existingVariants
        .filter(
          (variant) =>
            !desiredKeys.has(variantKey(variant.size, variant.color))
        )
        .map((variant) => variant.id);
      if (removedVariantIds.length > 0) {
        await transaction.productVariant.deleteMany({
          where: { id: { in: removedVariantIds } },
        });
      }
      if (input.images) {
        await transaction.productImage.deleteMany({
          where: { productId: current.id },
        });
        await transaction.productImage.createMany({
          data: images.map(([color, url]) => ({
            productId: current.id,
            color,
            url,
          })),
        });
      }
    });

    const updated = await prisma.product.findUniqueOrThrow({
      where: { id: current.id },
      include: productInclude,
    });
    response.json(mapProduct(updated));
  }
);

app.delete(
  "/api/admin/products/:id",
  authenticate,
  requireAdmin,
  async (request, response) => {
    const id = pathId(request);
    if (!id) {
      response.status(404).json({ error: "Product not found." });
      return;
    }
    const product = await prisma.product.updateMany({
      where: { id, active: true },
      data: { active: false },
    });
    if (product.count === 0) {
      response.status(404).json({ error: "Product not found." });
      return;
    }
    response.status(204).end();
  }
);

app.get(
  "/api/admin/users",
  authenticate,
  requireAdmin,
  async (_request, response) => {
    const records = await prisma.user.findMany({
      where: { role: "customer" },
      orderBy: { createdAt: "desc" },
    });
    response.json(records.map((user) => publicUser(mapUser(user))));
  }
);

app.post(
  "/api/admin/users",
  authenticate,
  requireAdmin,
  async (request, response, next) => {
    const input = parseBody(userCreateSchema, request, response);
    if (!input) return;
    try {
      const user = await prisma.user.create({
        data: {
          email: input.email,
          passwordHash: input.password
            ? await hashPassword(input.password)
            : null,
          fullName: input.fullName,
          avatar: "/users/1.png",
          phone: input.phone,
          address: input.address,
          city: input.city,
        },
      });
      response.status(201).json(publicUser(mapUser(user)));
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        response.status(409).json({ error: "This email is already registered." });
        return;
      }
      next(error);
    }
  }
);

app.get(
  "/api/admin/users/:id",
  authenticate,
  requireAdmin,
  async (request, response) => {
    const id = pathId(request);
    if (!id) {
      response.status(404).json({ error: "Customer not found." });
      return;
    }
    const user = await prisma.user.findFirst({
      where: { id, role: "customer" },
    });
    if (!user) {
      response.status(404).json({ error: "Customer not found." });
      return;
    }
    const orderRecords = await prisma.order.findMany({
      where: { userId: user.id },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    response.json({
      user: publicUser(mapUser(user)),
      orders: orderRecords.map(mapOrder),
      totalSpent: roundMoney(
        orderRecords
          .filter((order) => order.status !== "cancelled")
          .reduce((sum, order) => sum + Number(order.total), 0)
      ),
    });
  }
);

app.patch(
  "/api/admin/users/:id",
  authenticate,
  requireAdmin,
  async (request, response, next) => {
    const input = parseBody(userUpdateSchema, request, response);
    if (!input) return;
    const id = pathId(request);
    if (!id) {
      response.status(404).json({ error: "Customer not found." });
      return;
    }
    const existing = await prisma.user.findFirst({
      where: { id, role: "customer" },
    });
    if (!existing) {
      response.status(404).json({ error: "Customer not found." });
      return;
    }
    try {
      const user = await prisma.user.update({
        where: { id: existing.id },
        data: input,
      });
      response.json(publicUser(mapUser(user)));
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        response.status(409).json({ error: "This email is already registered." });
        return;
      }
      next(error);
    }
  }
);

app.post(
  "/api/admin/orders",
  authenticate,
  requireAdmin,
  async (request, response) => {
    const input = parseBody(manualOrderSchema, request, response);
    if (!input) return;
    const customer = await prisma.user.findFirst({
      where: {
        id: input.userId,
        role: "customer",
        status: "active",
      },
    });
    if (!customer) {
      response.status(404).json({ error: "Active customer not found." });
      return;
    }
    const orderStatus =
      input.status === "success"
        ? "delivered"
        : input.status === "failed"
          ? "cancelled"
          : input.status;
    const order = await prisma.order.create({
      data: {
        userId: customer.id,
        customerName: customer.fullName || customer.email,
        customerEmail: customer.email,
        shippingName: customer.fullName || customer.email,
        shippingEmail: customer.email,
        shippingPhone: customer.phone,
        shippingAddress: customer.address,
        shippingCity: customer.city,
        subtotal: input.amount,
        discount: 0,
        shippingFee: 0,
        total: input.amount,
        status: orderStatus,
        payments: {
          create: {
            userId: customer.id,
            fullName: customer.fullName || customer.email,
            email: customer.email,
            amount: input.amount,
            status: input.status,
            provider: "manual",
          },
        },
      },
      include: { items: true },
    });
    response.status(201).json(mapOrder(order));
  }
);

app.get(
  "/api/admin/orders",
  authenticate,
  requireAdmin,
  async (_request, response) => {
    const records = await prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    response.json(records.map(mapOrder));
  }
);

app.patch(
  "/api/admin/orders/:id",
  authenticate,
  requireAdmin,
  async (request, response) => {
    const input = parseBody(orderStatusSchema, request, response);
    if (!input) return;
    const id = pathId(request);
    if (!id) {
      response.status(404).json({ error: "Order not found." });
      return;
    }
    try {
      const order = await prisma.$transaction(async (transaction) => {
        const current = await transaction.order.findUnique({
          where: { id },
          include: { items: true },
        });
        if (!current) throw new HttpError(404, "Order not found.");

        if (current.status === "cancelled" && input.status !== "cancelled") {
          for (const item of current.items) {
            if (!item.variantId) continue;
            const inventory = await transaction.productVariant.updateMany({
              where: { id: item.variantId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (inventory.count !== 1) {
              throw new HttpError(
                409,
                `There is not enough stock to reopen order ${current.id}.`
              );
            }
          }
        } else if (
          current.status !== "cancelled" &&
          input.status === "cancelled"
        ) {
          for (const item of current.items) {
            if (!item.variantId) continue;
            await transaction.productVariant.update({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
        return transaction.order.update({
          where: { id: current.id },
          data: { status: input.status },
          include: { items: true },
        });
      });
      response.json(mapOrder(order));
    } catch (error) {
      if (error instanceof HttpError) {
        response.status(error.status).json({ error: error.message });
        return;
      }
      throw error;
    }
  }
);

app.get(
  "/api/admin/payments",
  authenticate,
  requireAdmin,
  async (_request, response) => {
    const records = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
    });
    response.json(records.map(mapPayment));
  }
);

app.get(
  "/api/admin/dashboard",
  authenticate,
  requireAdmin,
  async (_request, response) => {
    const [customerCount, productCount, orders] = await Promise.all([
      prisma.user.count({ where: { role: "customer" } }),
      prisma.product.count({ where: { active: true } }),
      prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);
    const activeOrders = orders.filter((order) => order.status !== "cancelled");
    const monthLabels = Array.from({ length: 6 }, (_value, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index), 1);
      return date;
    });
    const revenueByMonth = monthLabels.map((month) => {
      const monthOrders = activeOrders.filter((order) => {
        const orderDate = order.createdAt;
        return (
          orderDate.getFullYear() === month.getFullYear() &&
          orderDate.getMonth() === month.getMonth()
        );
      });
      return {
        month: month.toLocaleString("en-US", { month: "long" }),
        total: roundMoney(
          monthOrders.reduce((sum, order) => sum + Number(order.total), 0)
        ),
        successful: roundMoney(
          monthOrders
            .filter((order) => order.status === "delivered")
            .reduce((sum, order) => sum + Number(order.total), 0)
        ),
        orders: monthOrders.length,
        delivered: monthOrders.filter((order) => order.status === "delivered")
          .length,
      };
    });
    const unitsByProduct = new Map<string, number>();
    for (const order of activeOrders) {
      for (const item of order.items) {
        unitsByProduct.set(
          item.productId,
          (unitsByProduct.get(item.productId) ?? 0) + item.quantity
        );
      }
    }
    const popularIds = [...unitsByProduct.keys()];
    const popularProducts = popularIds.length
      ? await prisma.product.findMany({
          where: { id: { in: popularIds }, active: true },
          include: productInclude,
        })
      : [];
    const popularById = new Map(
      popularProducts.map((product) => [product.id, mapProduct(product)])
    );
    const latestOrders = orders.slice(0, 5).map((order) =>
      mapOrder(order)
    );

    response.json({
      totals: {
        customers: customerCount,
        products: productCount,
        orders: orders.length,
        revenue: roundMoney(
          activeOrders.reduce((sum, order) => sum + Number(order.total), 0)
        ),
      },
      revenueByMonth,
      latestOrders,
      popularProducts: [...unitsByProduct.entries()]
        .map(([productId, sold]) => {
          const product = popularById.get(productId);
          return product ? { ...product, sold } : undefined;
        })
        .filter((product) => product !== undefined)
        .sort((left, right) => right.sold - left.sold)
        .slice(0, 5),
      ordersByStatus: [
        "pending",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ].map((status) => ({
        status,
        count: orders.filter((order) => order.status === status).length,
      })),
    });
  }
);

app.use((_request, response) => {
  response.status(404).json({ error: "Endpoint not found." });
});

const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  _next
) => {
  console.error(error);
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.message });
    return;
  }
  if (
    error instanceof Error &&
    error.message === "Origin is not allowed by CORS."
  ) {
    response.status(403).json({ error: error.message });
    return;
  }
  const status =
    error instanceof Error && "status" in error ? error.status : undefined;
  if (status === 413) {
    response
      .status(413)
      .json({ error: "The uploaded product images are too large." });
    return;
  }
  response.status(500).json({ error: "An unexpected server error occurred." });
};
app.use(errorHandler);

const start = async () => {
  await prisma.$connect();
  await seedDatabase();
  app.listen(port, () => {
    console.log(`E-commerce API listening on http://localhost:${port}`);
  });
};

start().catch(async (error: unknown) => {
  console.error("Could not start the API.", error);
  await prisma.$disconnect();
  process.exitCode = 1;
});
