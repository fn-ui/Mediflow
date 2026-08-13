import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().toLowerCase(),
  password: z.string().min(12).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/),
  role: z.enum(["doctor", "patient"]),
  specialty: z.string().trim().max(80).optional(),
  licenseNumber: z.string().trim().min(3).max(80).optional(),
});

export const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(1).max(128),
});

export const appointmentSchema = z.object({
  doctorId: z.string().min(1),
  date: z.iso.datetime(),
  reason: z.string().trim().min(3).max(500),
});

export const profileSchema = z.object({
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(200).optional(),
  dateOfBirth: z.string().date().optional(),
  emergencyContact: z.string().trim().max(100).optional(),
  bloodGroup: z.enum(["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).optional(),
  currentPassword: z.string().max(128).optional(),
  newPassword: z.string().min(12).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).optional(),
});

export const messageSchema = z.object({
  recipientId: z.string().min(1),
  body: z.string().trim().min(1).max(2000),
});
