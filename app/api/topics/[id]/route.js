import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function fail(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

// GET /api/topics/123 -> tópico + respostas (conta 1 visualização)
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const me = await currentUser();
    await query('UPDATE topics SET views = views + 1 WHERE id = $1', [id]);
    const { rows } = await query(
      `SELECT t.id, t.category, t.title, t.body, t.pinned, t.views, t.zip_name,
              t.zip_size, t.created_at, u.id AS author_id, u.nickname, u.display_name,
              (SELECT COUNT(*)::int FROM likes l WHERE l.topic_id = t.id) AS like_count,
              EXISTS (SELECT 1 FROM likes l WHERE l.topic_id = t.id AND l.user_id = $2) AS liked_by_me
       FROM topics t JOIN users u ON u.id = t.author_id WHERE t.id = $1`,
      [id, me?.id || 0],
    );
    if (!rows[0]) return fail('Tópico não encontrado.', 404);
    const replies = await query(
      `SELECT r.id, r.body, r.created_at, u.id AS author_id, u.nickname, u.display_name
       FROM replies r JOIN users u ON u.id = r.author_id
       WHERE r.topic_id = $1 ORDER BY r.created_at ASC`,
      [id],
    );
    return NextResponse.json({ topic: rows[0], replies: replies.rows });
  } catch (e) {
    return fail(e.message || 'Erro no servidor.', 500);
  }
}

// PATCH /api/topics/123 { pinned: true|false } — só o dono (admin)
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const me = await currentUser();
    if (!me?.isAdmin) return fail('Só o dono do fórum pode fixar tópicos.', 403);
    const data = await request.json().catch(() => ({}));
    await query('UPDATE topics SET pinned = $1 WHERE id = $2', [!!data.pinned, id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e.message || 'Erro no servidor.', 500);
  }
}

// DELETE /api/topics/123 — autor ou dono (o ZIP vai junto)
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const me = await currentUser();
    if (!me) return fail('Faça login primeiro.', 401);
    const { rows } = await query('SELECT author_id FROM topics WHERE id = $1', [id]);
    if (!rows[0]) return fail('Tópico não encontrado.', 404);
    if (rows[0].author_id !== me.id && !me.isAdmin) {
      return fail('Você só pode apagar os seus próprios tópicos.', 403);
    }
    await query('DELETE FROM topics WHERE id = $1', [id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e.message || 'Erro no servidor.', 500);
  }
}
