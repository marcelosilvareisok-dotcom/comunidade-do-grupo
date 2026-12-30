import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';

const COOKIE = 'comunidade_sessao';

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) {
    throw new Error('AUTH_SECRET não configurada (mínimo 16 caracteres). Veja o README.md.');
  }
  return new TextEncoder().encode(s);
}

export async function createSession(user) {
  const token = await new SignJWT({
    nickname: user.nickname,
    displayName: user.display_name,
    isAdmin: !!user.is_admin,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret());
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function currentUser() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return {
      id: Number(payload.sub),
      nickname: payload.nickname,
      displayName: payload.displayName,
      isAdmin: !!payload.isAdmin,
    };
  } catch {
    return null;
  }
}

export function isAdminNickname(nickname) {
  const admin = (process.env.ADMIN_NICKNAME || '').trim().toLowerCase();
  return !!admin && nickname.trim().toLowerCase() === admin;
}
