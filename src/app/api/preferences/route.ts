import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";
import {
  BeansVariantSchema,
  DEFAULT_BEANS_VARIANT,
  DEFAULT_SPIRIT_VARIANT,
  SpiritVariantSchema
} from "@/lib/mascots/variants";

const updatePrefsSchema = z.object({
  beans_color_variant: BeansVariantSchema.optional(),
  spirit_color_variant: SpiritVariantSchema.optional()
});

export async function GET() {
  try {
    const session = await requireAuthenticatedSession();
    if (session.isDevFallback) {
      return NextResponse.json({
        beans_color_variant: DEFAULT_BEANS_VARIANT,
        spirit_color_variant: DEFAULT_SPIRIT_VARIANT,
        persisted: false
      });
    }

    const { data, error } = await session.supabase
      .from("user_preferences")
      .select("beans_color_variant, spirit_color_variant")
      .eq("user_id", session.userId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      beans_color_variant: data?.beans_color_variant ?? DEFAULT_BEANS_VARIANT,
      spirit_color_variant: data?.spirit_color_variant ?? DEFAULT_SPIRIT_VARIANT,
      persisted: true
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({
        beans_color_variant: DEFAULT_BEANS_VARIANT,
        spirit_color_variant: DEFAULT_SPIRIT_VARIANT,
        persisted: false
      });
    }
    return NextResponse.json({ error: "Failed to load preferences" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await requireAuthenticatedSession();
    const body = await req.json();
    const parsed = updatePrefsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid mascot color variant" }, { status: 400 });
    }

    if (session.isDevFallback) {
      return NextResponse.json({
        beans_color_variant: parsed.data.beans_color_variant ?? DEFAULT_BEANS_VARIANT,
        spirit_color_variant: parsed.data.spirit_color_variant ?? DEFAULT_SPIRIT_VARIANT,
        persisted: false
      });
    }

    const { data: existing } = await session.supabase
      .from("user_preferences")
      .select("beans_color_variant, spirit_color_variant")
      .eq("user_id", session.userId)
      .maybeSingle();

    const nextBeans =
      parsed.data.beans_color_variant ?? existing?.beans_color_variant ?? DEFAULT_BEANS_VARIANT;
    const nextSpirit =
      parsed.data.spirit_color_variant ?? existing?.spirit_color_variant ?? DEFAULT_SPIRIT_VARIANT;

    const { data, error } = await session.supabase
      .from("user_preferences")
      .upsert(
        {
          user_id: session.userId,
          beans_color_variant: nextBeans,
          spirit_color_variant: nextSpirit,
          updated_at: new Date().toISOString()
        },
        { onConflict: "user_id" }
      )
      .select("beans_color_variant, spirit_color_variant")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      beans_color_variant: data.beans_color_variant,
      spirit_color_variant: data.spirit_color_variant,
      persisted: true
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to save preferences" }, { status: 500 });
  }
}
