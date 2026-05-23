import bcrypt from "bcryptjs";
import { ComplaintCategory, PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const roads = await prisma.department.upsert({
    where: { slug: "roads" },
    update: {},
    create: {
      name: "Roads and Transport",
      slug: "roads",
      description: "Road surface, potholes, signage, and transport infrastructure.",
      categories: [ComplaintCategory.POTHOLE]
    }
  });

  await prisma.department.upsert({
    where: { slug: "sanitation" },
    update: {},
    create: {
      name: "Sanitation",
      slug: "sanitation",
      description: "Garbage collection and public cleanliness.",
      categories: [ComplaintCategory.GARBAGE, ComplaintCategory.DRAINAGE]
    }
  });

  await prisma.department.upsert({
    where: { slug: "utilities" },
    update: {},
    create: {
      name: "Utilities",
      slug: "utilities",
      description: "Water leakage and streetlight maintenance.",
      categories: [ComplaintCategory.WATER_LEAKAGE, ComplaintCategory.BROKEN_STREETLIGHT]
    }
  });

  await upsertUser("admin@civiq.local", "CiviqAdmin#2026", Role.SUPER_ADMIN, "Civiq Operations Admin");
  await upsertUser("citizen@civiq.local", "CiviqCitizen#2026", Role.CITIZEN, "Ananya Citizen", undefined, "Ward 12");
  await upsertUser("roads.officer@civiq.local", "CiviqOfficer#2026", Role.OFFICER, "Rahul Roads Officer", roads.id);
}

async function upsertUser(email: string, password: string, role: Role, fullName: string, departmentId?: string, ward?: string) {
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      role,
      passwordHash: await bcrypt.hash(password, 12),
      profile: { create: { fullName, departmentId, ward } }
    }
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async error => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
