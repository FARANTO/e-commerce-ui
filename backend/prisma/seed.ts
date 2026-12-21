import "dotenv/config";
import { prisma } from "../src/prisma.js";
import { seedDatabase } from "../src/store.js";

const main = async () => {
  await prisma.$connect();
  await seedDatabase();
};

main()
  .catch((error: unknown) => {
    console.error("Could not seed the database.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
