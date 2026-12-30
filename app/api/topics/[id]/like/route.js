import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// POST /api/topics/123/like -> alterna curtida
export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const me = await currentUser();
    if (!me) return NextResponse.json({ error: 'Faça login para curtir.' }, { status: 401 });
    const removed = await query('DELETE FROM likes WHERE topic_id = $1 AND user_id = $2', [
      id,
      me.id,
    ]);
    let liked = false;
    if (removed.rowCount === 0) {
      await query('INSERT INTO likes (topic_id, user_id) VALUES ($1, $2)', [id, me.id]);
      liked = true;
    }
    const { rows } = await query(
      'SELECT COUNT(*)::int AS total FROM likes WHERE topic_id = $1',
      [id],
    );
    return NextResponse.json({ ok: true, liked, likeCount: rows[0].total });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Erro no servidor.' }, { status: 500 });
  }
}
