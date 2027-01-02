import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getAdminSessionRole,
  isUsingDefaultPassword,
  verifyAdminPasswordRole,
} from "@/lib/admin-auth";

export async function GET() {
  const role = await getAdminSessionRole();
  return NextResponse.json({
    authenticated: role !== null,
    role,
    usingDefaultPassword: isUsingDefaultPassword(),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { password?: string };
    const password = typeof body.password === "string" ? body.password : "";

    if (isUsingDefaultPassword()) {
      return NextResponse.json(
        {
          error:
            "ADMIN_PASSWORD belum diatur. Silakan buat file .env.local (atau set Environment Variable di hosting) lalu restart server.",
        },
        { status: 503 }
      );
    }

    const role = verifyAdminPasswordRole(password);
    if (!role) {
      return NextResponse.json(
        { error: "Kata sandi salah. Silakan coba lagi." },
        { status: 401 }
      );
    }

    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto === "https" || new URL(request.url).protocol === "https:";

    const token = createSessionToken(role);
    const response = NextResponse.json({ authenticated: true, role });

    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 hari
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false, role: null });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
