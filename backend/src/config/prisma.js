// Shared Prisma Client instance.
// Reusing one client prevents opening too many PostgreSQL connections during development.

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
