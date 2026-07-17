import { z } from 'zod';

const httpUrl = z.string().url().refine((value) => /^https?:\/\//i.test(value), 'Use an http(s) URL');

export const organiserSignupSchema = z.object({
  companyName: z.string().min(2),
  contactPerson: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8)
});

export const eventSchema = z.object({
  name: z.string().min(2),
  venue: z.string().min(2),
  city: z.string().min(2),
  startDate: z.string().min(4),
  endDate: z.string().min(4),
  organiserLogoUrl: httpUrl.optional().or(z.literal('')),
  eventLogoUrl: httpUrl.optional().or(z.literal('')),
  brandColor: z.string().optional(),
  contactEmail: z.string().email().optional().or(z.literal('')),
  contactPhone: z.string().optional(),
  consentText: z.string().min(20)
}).refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
  message: 'End date must be on or after the start date',
  path: ['endDate']
});

export const eventSettingsSchema = z.object({
  status: z.enum(['DRAFT', 'LIVE', 'COMPLETED', 'ARCHIVED']),
  visitorFormEnabled: z.boolean(),
  exhibitorFormEnabled: z.boolean()
});

export const visitorSchema = z.object({
  eventId: z.string().min(1),
  eventSlug: z.string().min(1),
  name: z.string().min(2),
  phone: z.string().min(6),
  email: z.string().email(),
  company: z.string().min(2),
  designation: z.string().min(2),
  city: z.string().min(2),
  interestCategory: z.string().min(2),
  consentAccepted: z.literal('on')
});

export const exhibitorSchema = z.object({
  eventId: z.string().min(1),
  eventSlug: z.string().min(1),
  boothNumber: z.string().optional(),
  companyName: z.string().min(2),
  contactPerson: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  category: z.string().min(2),
  hall: z.string().optional(),
  zone: z.string().optional(),
  catalogUrl: httpUrl.optional().or(z.literal('')),
  website: httpUrl.optional().or(z.literal('')),
  profileDescription: z.string().optional(),
  logoUrl: httpUrl.optional().or(z.literal(''))
});
