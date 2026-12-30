import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { createSession, destroySession, currentUser, isAdminNickname } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function fail(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

// GET /api/auth -> quem está logado
export async function GET() {
  const user = await currentUser();
  return NextResponse.json({ user });
}

// POST /api/auth { action: 'register'|'login'|'logout'|'profile', ... }
export async function POST(request) {
  try {
    const data = await request.json().catch(() => ({}));
    const action = data.action;

    if (action === 'logout') {
      await destroySession();
      return NextResponse.json({ ok: true });
    }

    if (action === 'profile') {
      const me = await currentUser();
      if (!me) return fail('Faça login primeiro.', 401);
      const bio = String(data.bio || '').slice(0, 300);
      const displayName = String(data.displayName || '').trim().slice(0, 60);
      if (!displayName) return fail('Informe seu nome.');
      const { rows } = await query(
        'UPDATE users SET bio = $1, display_name = $2 WHERE id = $3 RETURNING *',
        [bio, displayName, me.id],
      );
      await createSession(rows[0]);
      return NextResponse.json({ ok: true });
    }

    const nickname = String(data.nickname || '').trim().toLowerCase();
    const password = String(data.password || '');
    if (!/^[a-z0-9_.-]{3,30}$/.test(nickname)) {
      return fail('Apelido: use de 3 a 30 letras minúsculas, números, ponto, hífen ou underline.');
    }
    if (password.length < 6) return fail('A senha precisa ter pelo menos 6 caracteres.');

    if (action === 'register') {
      const displayName = String(data.displayName || '').trim().slice(0, 60) || nickname;
      const hash = await bcrypt.hash(password, 10);
      try {
        const { rows } = await query(
          `INSERT INTO users (nickname, display_name, password_hash, bio, is_admin)
           VALUES ($1, $2, $3, $4, $5) RETURNING *`,
          [nickname, displayName, hash, String(data.bio || '').slice(0, 300), isAdminNickname(nickname)],
        );
        await createSession(rows[0]);
        return NextResponse.json({ ok: true });
      } catch (e) {
        if (e.code === '23505') return fail('Esse apelido já existe. Escolha outro ou faça login.');
        throw e;
      }
    }

    if (action === 'login') {
      const { rows } = await query('SELECT * FROM users WHERE nickname = $1', [nickname]);
      const user = rows[0];
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return fail('Apelido ou senha incorretos.', 401);
      }
      // Se o apelido do dono foi configurado depois do cadastro, promove agora.
      if (!user.is_admin && isAdminNickname(nickname)) {
        const updated = await query(
          'UPDATE users SET is_admin = TRUE WHERE id = $1 RETURNING *',
          [user.id],
        );
        await createSession(updated.rows[0]);
      } else {
        await createSession(user);
      }
      return NextResponse.json({ ok: true });
    }

    return fail('Ação desconhecida.');
  } catch (e) {
    return fail(e.message || 'Erro no servidor.', 500);
  }
}
