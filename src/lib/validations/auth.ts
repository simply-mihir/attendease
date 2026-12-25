import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  timezone: z.string().optional().default("Asia/Kolkata"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

export const deleteAccountSchema = z.object({
  confirmEmail: z.string().email("Invalid email"),
  // Only required for accounts that have a password set (OAuth-only accounts have none
  // to verify) — enforced in the route handler itself, since it depends on the user.
  password: z.string().optional(),
});
