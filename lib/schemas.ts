import { z } from "zod";
import { isValidHttpUrl, normalizeUrl } from "./sava-logic";

export const linkFormSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "URL wajib diisi")
    .refine((val) => isValidHttpUrl(normalizeUrl(val)), {
      message: "Masukkan URL yang valid (contoh: https://...)",
    }),
  title: z
    .string()
    .trim()
    .max(240, "Judul maksimal 240 karakter")
    .optional()
    .or(z.literal("")),
  categoryId: z.string().nullable().optional(),
  tagIds: z.array(z.string()).optional(),
});

export type LinkFormValues = z.infer<typeof linkFormSchema>;

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi")
    .max(60, "Nama kategori maksimal 60 karakter"),
  icon: z.string().trim().min(1, "Ikon kategori wajib dipilih"),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna harus hex 6 digit"),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const tagFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama tag wajib diisi")
    .max(40, "Nama tag maksimal 40 karakter"),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna harus hex 6 digit"),
});

export type TagFormValues = z.infer<typeof tagFormSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("Masukkan email yang valid"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, "Nama lengkap wajib diisi")
      .max(80, "Maksimal 80 karakter"),
    email: z.string().trim().email("Masukkan email yang valid"),
    password: z.string().min(6, "Kata sandi minimal 6 karakter"),
    confirmPassword: z.string().min(6, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Masukkan email yang valid"),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: z.string().min(6, "Kata sandi minimal 6 karakter"),
    confirmPassword: z.string().min(6, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
