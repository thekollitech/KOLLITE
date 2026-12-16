import { NextResponse } from "next/server";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";

export async function GET() {
  try {
    const session = await requireAuthenticatedSession();
    return NextResponse.json({
      userId: session.userId,
      email: session.email,
      workspaceId: session.workspaceId,
      role: session.role,
      isDevFallback: session.isDevFallback
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to verify session" }, { status: 500 });
  }
}
