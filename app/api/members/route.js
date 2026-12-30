import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

// GET /api/members
export async function GET() {
  try {
    const { rows } = await query(
      `SELECT u.id, u.nickname, u.display_name, u.bio, u.is_admin, u.created_at,
              (SELECT COUNT(*)::int FROM topics t WHERE t.author_id = u.id) AS topic_count,
              (SELECT COUNT(*)::int FROM replies r WHERE r.author_id = u.id) AS reply_count
       FROM users u ORDER BY u.is_admin DESC, u.created_at ASC LIMIT 500`,
    );
    return NextResponse.json({ members: rows });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Erro no servidor.' }, { status: 500 });
  }
}
