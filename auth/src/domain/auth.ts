import { z } from 'zod';

const storeId = z.uuid().transform((value) => value.toLowerCase());
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const pkceValue = z.string().regex(/^[A-Za-z0-9._~-]{43,128}$/);

const authorization = {
  storeId,
  email,
  redirectUri: z.url(),
  codeChallenge: pkceValue,
};

const name = z.string().trim().min(2).max(80);
const phone = z
  .string()
  .transform((value) => value.replace(/\D/g, ''))
  .pipe(z.string().regex(/^\d{10,11}$/));
const newPassword = z.string().min(8).max(128);
const currentPassword = z.string().min(1).max(128);

export const forgotPasswordSchema = z.object({ storeId, email });

export const resetPasswordSchema = z.object({ token: z.string().min(1).max(100), password: newPassword });

export const staffSchema = z.object({ name, email, password: newPassword, role: z.enum(['store_staff', 'courier']).default('store_staff') });

export const profileSchema = z.object({ name, phone });

export const changePasswordSchema = z.object({ currentPassword, newPassword });

export const deleteAccountSchema = z.object({ password: currentPassword });

export const registerSchema = z.object({
  ...authorization,
  name,
  phone,
  password: newPassword,
});

export const loginSchema = z.object({ ...authorization, password: currentPassword });

export const tokenSchema = z.discriminatedUnion('grantType', [
  z.object({
    grantType: z.literal('authorization_code'),
    code: z.string().min(1),
    codeVerifier: pkceValue,
    redirectUri: z.url(),
  }),
  z.object({ grantType: z.literal('refresh_token'), refreshToken: z.string().min(1) }),
]);

export const logoutSchema = z.object({ refreshToken: z.string().min(1) });

export interface User {
  id: string;
  storeId: string;
  role: string;
  email: string;
  name: string;
  phone: string | null;
  passwordHash: string;
  blockedAt: Date | null;
}

export interface NewUser {
  storeId: string;
  email: string;
  name: string;
  phone: string;
  passwordHash: string;
  role?: string;
}

export interface NewSession {
  userId: string;
  familyId: string;
  refreshTokenHash: string;
  expiresAt: Date;
}

export interface NewAuthCode {
  codeHash: string;
  userId: string;
  redirectUri: string;
  codeChallenge: string;
  expiresAt: Date;
}
