import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@tyf/shared";
import { getPrisma } from "../src/lib/prisma";

const prisma = getPrisma();

/** Inserts finance categories and placeholder site settings; safe to run repeatedly. */
async function main() {
  const categories = [
    ...INCOME_CATEGORIES.map((name, i) => ({ name, type: "INCOME" as const, sortOrder: i })),
    ...EXPENSE_CATEGORIES.map((name, i) => ({ name, type: "EXPENSE" as const, sortOrder: i })),
  ];
  for (const c of categories) {
    await prisma.category.upsert({
      where: { name_type: { name: c.name, type: c.type } },
      update: {},
      create: c,
    });
  }

  const settings = {
    "giving.gcash": { number: "0917 000 0000", name: "Toledo Youth Fusion", sample: true },
    "giving.bank": {
      bank: "Sample Bank",
      accountName: "Toledo Youth Fusion",
      accountNo: "0000 0000 0000",
      sample: true,
    },
    "contact.email": { email: "info@toledoyouthfusion.example.org", sample: true },
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
