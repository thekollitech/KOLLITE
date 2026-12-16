import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional().or(z.literal(""))
});

const serverEnvSchema = publicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional().or(z.literal("")),
  REDIS_URL: z.string().min(1).optional().or(z.literal(""))
});

export function getPublicEnv() {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
  });

  if (!parsed.success) {
    return {
      supabaseUrl: "",
      supabaseAnonKey: "",
      isSupabaseConfigured: false
    };
  }

  const supabaseUrl = parsed.data.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const supabaseAnonKey = parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

  return {
    supabaseUrl,
    supabaseAnonKey,
    isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey)
  };
}

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must never be called in client-side code.");
  }

  const parsed = serverEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    REDIS_URL: process.env.REDIS_URL ?? ""
  });

  if (!parsed.success) {
    return {
      supabaseUrl: "",
      supabaseAnonKey: "",
      serviceRoleKey: "",
      redisUrl: "",
      isSupabaseConfigured: false
    };
  }

  const d = parsed.data;
  return {
    supabaseUrl: d.NEXT_PUBLIC_SUPABASE_URL ?? "",
    supabaseAnonKey: d.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    serviceRoleKey: d.SUPABASE_SERVICE_ROLE_KEY ?? "",
    redisUrl: d.REDIS_URL ?? "",
    isSupabaseConfigured: Boolean(d.NEXT_PUBLIC_SUPABASE_URL && d.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  };
}
