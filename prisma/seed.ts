import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

async function main() {
  await db.appartement.upsert({
    where: { slug: "appart-1" },
    update: {},
    create: {
      slug: "appart-1",
      nomFr: "Appartement 1",
      nomEn: "Apartment 1",
      descriptionFr: "Description FR à remplir.",
      descriptionEn: "EN description to fill.",
      equipementsFr: ["Wi-Fi", "Cuisine équipée"],
      equipementsEn: ["Wi-Fi", "Kitchen"],
      photos: [],
      prixParNuit: 10000,
    },
  });
  await db.appartement.upsert({
    where: { slug: "appart-2" },
    update: {},
    create: {
      slug: "appart-2",
      nomFr: "Appartement 2",
      nomEn: "Apartment 2",
      descriptionFr: "Description FR à remplir.",
      descriptionEn: "EN description to fill.",
      equipementsFr: ["Wi-Fi", "Parking"],
      equipementsEn: ["Wi-Fi", "Parking"],
      photos: [],
      prixParNuit: 12000,
    },
  });
}
main().finally(() => db.$disconnect());
