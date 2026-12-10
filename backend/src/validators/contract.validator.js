const { z } = require('zod');
const STATUSES = ['DRAFT', 'ACTIVE', 'EXECUTED', 'EXPIRED'];
const CREATABLE = ['DRAFT', 'ACTIVE'];

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

const partySchema = z.object({
  name: z.string().trim().min(1).max(255),
  email: z.union([z.string().trim().email().max(255), z.literal('')]).optional(),
  partyType: z.union([z.string().trim().max(50), z.literal('')]).optional(),
});

const contractFields = z.object({
  title: z.string().trim().min(1).max(255),
  description: z.string().trim().max(5000).optional().nullable(),
  parties: z.array(partySchema).max(20).optional().default([]),
  startDate: dateString,
  endDate: dateString,
  status: z.enum(CREATABLE).optional().default('DRAFT'),
}).strict().refine((value) => value.endDate >= value.startDate, {
  message: 'End date must not be earlier than start date',
  path: ['endDate'],
});

const createContractSchema = z.object({
  body: contractFields,
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
});

const updateContractSchema = z.object({
  body: z.object({
    expectedVersion: z.number().int().positive(),
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    parties: z.array(partySchema).max(20).optional(),
    startDate: dateString.optional(),
    endDate: dateString.optional(),
    status: z.enum(STATUSES).optional(),
  }).strict(),
  query: z.object({}).passthrough(),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const listContractsSchema = z.object({
  body: z.object({}).optional().default({}),
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(50).optional(),
    search: z.string().trim().max(200).optional(),
    status: z.enum(STATUSES).optional(),
    startDate: dateString.optional(),
    endDate: dateString.optional(),
    sortBy: z.enum(['createdAt', 'updatedAt']).optional(),
    order: z.enum(['asc', 'desc']).optional(),
  }),
  params: z.object({}).passthrough(),
});

const idParamSchema = z.object({
  body: z.any().optional(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().uuid() }),
});

const versionParamSchema = z.object({
  body: z.any().optional(),
  query: z.object({}).passthrough(),
  params: z.object({
    id: z.string().uuid(),
    version: z.coerce.number().int().positive(),
  }),
});

const compareQuerySchema = z.object({
  body: z.any().optional(),
  query: z.object({
    from: z.coerce.number().int().positive(),
    to: z.coerce.number().int().positive(),
  }),
  params: z.object({ id: z.string().uuid() }),
});

module.exports = {
  createContractSchema,
  updateContractSchema,
  listContractsSchema,
  idParamSchema,
  versionParamSchema,
  compareQuerySchema,
};
