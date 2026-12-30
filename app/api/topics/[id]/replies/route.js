import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// POST /api/topics/123/replies { body } — ou DELETE com { replyId }
export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const me = await currentUser();
    if (!me) return NextResponse.json({ error: 'Faça login para responder.' }, { status: 401 });
    const data = await request.json().catch(() => ({}));
    const body = String(data.body || '').trim().slice(0, 5000);
    if (!body) return NextResponse.json({ error: 'Escreva a resposta.' }, { status: 400 });
    await query('INSERT INTO replies (topic_id, author_id, body) VALUES ($1, $2, $3)', [
      id,
      me.id,
      body,
    ]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Erro no servidor.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const me = await currentUser();
    if (!me) return NextResponse.json({ error: 'Faça login primeiro.' }, { status: 401 });
    const data = await request.json().catch(() => ({}));
    const { rows } = await query('SELECT author_id FROM replies WHERE id = $1', [data.replyId]);
    if (!rows[0]) return NextResponse.json({ error: 'Resposta não encontrada.' }, { status: 404 });
    if (rows[0].author_id !== me.id && !me.isAdmin) {
      return NextResponse.json({ error: 'Você só pode apagar as suas respostas.' }, { status: 403 });
    }
    await query('DELETE FROM replies WHERE id = $1', [data.replyId]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Erro no servidor.' }, { status: 500 });
  }
}
