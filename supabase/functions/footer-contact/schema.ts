import { z } from 'npm:zod@3.23.8';
export const LegacyContactBody = z.object({
  email: z.string().trim().email().max(255),
  message: z.string().trim().min(1).max(2000),
  newsletter: z.boolean(),
  language: z.enum(['de', 'en']),
  trap: z.string().max(200).default(''),
}).strict();
export const NewsletterBody = z.object({
  purpose: z.literal('newsletter'),
  email: z.string().trim().email().max(255),
  language: z.enum(['de', 'en']),
  trap: z.string().max(200).default(''),
}).strict();
export const ContactBody = z.union([NewsletterBody, LegacyContactBody]);
