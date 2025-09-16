import { seed } from "drizzle-seed";
import { db } from "@/db";
import * as schema from "@/db/schema";

async function seedDatabase() {
  console.log("🧹 Clearing existing data...");
  await db.delete(schema.buyerHistory);
  await db.delete(schema.buyer);
  await db.delete(schema.session);
  await db.delete(schema.account);
  await db.delete(schema.verification);
  await db.delete(schema.user);
  console.log("✅ Cleared existing data");

  console.log("🌱 Creating admin user...");

  // Create a single admin user
  const [adminUser] = await db
    .insert(schema.user)
    .values({
      name: "Admin User",
      email: "admin@leadnest.com",
      emailVerified: true,
      image: null,
    })
    .returning();

  console.log("✅ Created admin user:", adminUser.email);

  const userIds = [adminUser.id];

  await seed(db, { buyer: schema.buyer }).refine((f) => ({
    buyer: {
      columns: {
        fullName: f.fullName(),
        email: f.email(),
        phone: f.phoneNumber({ template: "+123######" }),
        city: f.valuesFromArray({
          values: schema.cityEnum.enumValues,
        }),
        propertyType: f.valuesFromArray({
          values: schema.propertyTypeEnum.enumValues,
        }),
        bhk: f.valuesFromArray({
          values: schema.bhkEnum.enumValues,
        }),
        purpose: f.valuesFromArray({
          values: schema.purposeEnum.enumValues,
        }),
        budgetMin: f.int({ minValue: 500000, maxValue: 2000000 }),
        budgetMax: f.int({ minValue: 2000000, maxValue: 10000000 }),
        timeline: f.valuesFromArray({
          values: schema.timelineEnum.enumValues,
        }),
        source: f.valuesFromArray({
          values: schema.sourceEnum.enumValues,
        }),
        status: f.valuesFromArray({
          values: schema.statusEnum.enumValues,
        }),
        notes: f.loremIpsum({ sentencesCount: 2 }),
        tags: f.json(),
        ownerId: f.valuesFromArray({ values: userIds }),
      },
      count: 100,
    },
  }));

  console.log("✅ Seeded the buyers table with admin user relationship");

  const buyers = await db.select({ id: schema.buyer.id }).from(schema.buyer);
  const buyerIds = buyers.map((b) => b.id);

  await seed(db, { buyerHistory: schema.buyerHistory }).refine((f) => ({
    buyerHistory: {
      columns: {
        buyerId: f.valuesFromArray({ values: buyerIds }),
        changedBy: f.valuesFromArray({ values: userIds }),
        diff: f.json(),
      },
      count: 50,
    },
  }));

  console.log("✅ Seeded the buyer history table");
  console.log("🌱 Seeding completed.");
}

seedDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.log(err);
    process.exit(1);
  });
