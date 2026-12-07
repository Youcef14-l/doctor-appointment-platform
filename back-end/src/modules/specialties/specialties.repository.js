import { prisma } from "../../config/database.js";

export const specialtiesRepository = {
  findAll({ activeOnly = true } = {}) {
    return prisma.specialty.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { doctors: true },
        },
      },
    });
  },

  findById(id) {
    return prisma.specialty.findUnique({
      where: { id },
      include: {
        _count: {
          select: { doctors: true },
        },
      },
    });
  },

  findByName(name) {
    return prisma.specialty.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });
  },

  create(data) {
    return prisma.specialty.create({ data });
  },

  update(id, data) {
    return prisma.specialty.update({
      where: { id },
      data,
    });
  },

  delete(id) {
    return prisma.specialty.delete({
      where: { id },
    });
  },
};
