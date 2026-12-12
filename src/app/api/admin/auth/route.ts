import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'karateadmin123';
const SESSION_TOKEN = 'karateking_admin_auth_2026';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password, action } = body;

    // Logout
    if (action === 'logout') {
      const response = NextResponse.json({ success: true });
      response.cookies.set('admin_auth', '', {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        maxAge: 0,
        path: '/'
      });
      return response;
    }

    // Login
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      const response = NextResponse.json({ success: true });
      response.cookies.set('admin_auth', SESSION_TOKEN, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/'
      });
      return response;
    }

    return NextResponse.json(
      { success: false, error: 'Invalid username or password.' },
      { status: 401 }
    );
  } catch (e) {
    return NextResponse.json({ success: false, error: 'Invalid request.' }, { status: 400 });
  }
}

