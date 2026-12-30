import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { CATEGORIES } from '@/lib/categories';

export const dynamic = 'force-dynamic';
const MAX_ZIP = 10 * 1024 * 1024; // 10 MB

function fail(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

// GET /api/topics?category=skills&q=texto
export async function GET(request) {
  try {
    const me = await currentUser();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || '';
    const q = (searchParams.get('q') || '').trim();
    const conditions = [];
    const params = [];
    if (category && CATEGORIES.some((c) => c.slug === category)) {
      params.push(category);
      conditions.push(`t.category = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      conditions.push(
        `(t.title ILIKE $${params.length} OR t.body ILIKE $${params.length} OR t.zip_name ILIKE $${params.length})`,
      );
    }
    params.push(me?.id || 0);
    const meParam = params.length;
    const { rows } = await query(
      `SELECT t.id, t.category, t.title, t.pinned, t.views, t.zip_name, t.zip_size,
              t.created_at, u.id AS author_id, u.nickname, u.display_name,
              (SELECT COUNT(*)::int FROM replies r WHERE r.topic_id = t.id) AS reply_count,
              (SELECT COUNT(*)::int FROM likes l WHERE l.topic_id = t.id) AS like_count,
              EXISTS (SELECT 1 FROM likes l WHERE l.topic_id = t.id AND l.user_id = $${meParam}) AS liked_by_me
       FROM topics t JOIN users u ON u.id = t.author_id
       ${conditions.length ? 'WHERE ' + conditions.join(' AND ') : ''}
       ORDER BY t.pinned DESC, t.created_at DESC
       LIMIT 200`,
      params,
    );
    return NextResponse.json({ topics: rows });
  } catch (e) {
    return fail(e.message || 'Erro no servidor.', 500);
  }
}

// POST /api/topics (multipart: category, title, body, zip opcional)
export async function POST(request) {
  try {
    const me = await currentUser();
    if (!me) return fail('Faça login para criar um tópico.', 401);
    const form = await request.formData();
    const category = String(form.get('category') || '');
    const title = String(form.get('title') || '').trim().slice(0, 160);
    const body = String(form.get('body') || '').trim().slice(0, 10000);
    if (!CATEGORIES.some((c) => c.slug === category)) return fail('Categoria inválida.');
    if (title.length < 3) return fail('O título precisa ter pelo menos 3 caracteres.');

    let zipName = null;
    let zipSize = null;
    let zipData = null;
    let zipUrl = null;
    // Caminho 1: ZIP já enviado direto ao Vercel Blob pelo navegador.
    const blobUrl = String(form.get('zipUrl') || '');
    if (blobUrl) {
      let parsed;
      try { parsed = new URL(blobUrl); } catch { return fail('Endereço do arquivo inválido.'); }
      if (!parsed.hostname.endsWith('.blob.vercel-storage.com')) {
        return fail('Endereço do arquivo inválido.');
      }
      zipUrl = blobUrl;
      zipName = String(form.get('zipName') || 'skill.zip').slice(0, 200);
      zipSize = Number(form.get('zipSize')) || null;
      if (!zipName.toLowerCase().endsWith('.zip')) return fail('O anexo precisa ser um arquivo .zip.');
      if (zipSize && zipSize > MAX_ZIP) return fail('O ZIP pode ter no máximo 10 MB.');
    }
    // Caminho 2: ZIP enviado pelo servidor (guardado no banco).
    const file = form.get('zip');
    if (file && typeof file === 'object' && file.size > 0) {
      if (!file.name.toLowerCase().endsWith('.zip')) return fail('O anexo precisa ser um arquivo .zip.');
      if (file.size > MAX_ZIP) return fail('O ZIP pode ter no máximo 10 MB.');
      const buffer = Buffer.from(await file.arrayBuffer());
      // Confere a assinatura real do ZIP (PK\x03\x04), não só o nome.
      if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
        return fail('Esse arquivo não é um ZIP de verdade.');
      }
      zipName = file.name.slice(0, 200);
      zipSize = file.size;
      zipData = buffer;
    }
    if (category === 'skills' && !zipData && !zipUrl) {
      return fail('Na categoria Skills, anexe o arquivo ZIP da skill.');
    }

    const { rows } = await query(
      `INSERT INTO topics (category, title, body, author_id, zip_name, zip_size, zip_data, zip_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [category, title, body, me.id, zipName, zipSize, zipData, zipUrl],
    );
    return NextResponse.json({ ok: true, id: rows[0].id });
  } catch (e) {
    return fail(e.message || 'Erro no servidor.', 500);
  }
}
