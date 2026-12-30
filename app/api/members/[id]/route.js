import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/members/123 -> perfil + tópicos da pessoa
// DELETE /api/members/123 -> só o dono apaga perfil de membro
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const { rows } = await query(
      `SELECT u.id, u.nickname, u.display_name, u.bio, u.is_admin, u.created_at,
              (SELECT COUNT(*)::int FROM topics t WHERE t.author_id = u.id) AS topic_count,
              (SELECT COUNT(*)::int FROM replies r WHERE r.author_id = u.id) AS reply_count
       FROM users u WHERE u.id = $1`,
      [id],
    );
    if (!rows[0]) return NextResponse.json({ error: 'Membro não encontrado.' }, { status: 404 });
    const topics = await query(
      `SELECT id, category, title, pinned, views, zip_name, created_at
       FROM topics WHERE author_id = $1 ORDER BY created_at DESC LIMIT 100`,
      [id],
    );
    return NextResponse.json({ member: rows[0], topics: topics.rows });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Erro no servidor.' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const me = await currentUser();
    if (!me?.isAdmin) {
      return NextResponse.json({ error: 'Só o dono pode apagar membros.' }, { status: 403 });
    }
    if (Number(id) === me.id) {
      return NextResponse.json({ error: 'Você não pode apagar a si mesmo.' }, { status: 400 });
    }
    await query('DELETE FROM users WHERE id = $1', [id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Erro no servidor.' }, { status: 500 });
  }
}
