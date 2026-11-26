const { z } = require('zod');

const CATEGORIES = ['technical', 'billing', 'account', 'feature_request', 'other'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

exports.register = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});
exports.login = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});
exports.createTicket = z.object({
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(10).max(5000),
  category: z.enum(CATEGORIES).default('other'),
  priority: z.enum(PRIORITIES).default('medium'),
});
exports.userUpdateTicket = z
  .object({
    title: z.string().trim().min(5).max(150),
    description: z.string().trim().min(10).max(5000),
    category: z.enum(CATEGORIES),
    priority: z.enum(PRIORITIES),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');
exports.adminUpdateTicket = z
  .object({ status: z.enum(STATUSES), priority: z.enum(PRIORITIES) })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');
exports.comment = z.object({ body: z.string().trim().min(1).max(2000) });
exports.listTickets = z.object({
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  category: z.enum(CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  userId: z.coerce.number().int().positive().optional(),
  sort: z.enum(['created_at', 'updated_at', 'priority']).default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
