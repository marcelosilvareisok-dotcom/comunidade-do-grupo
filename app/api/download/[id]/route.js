import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

// GET /api/download/123 -> baixa o ZIP anexado ao tópico 123
export async function GET(request, { params }) {
  const { id } = await params;
  const { rows } = await query(
    'SELECT zip_name, zip_data, zip_url FROM topics WHERE id = $1 AND (zip_data IS NOT NULL OR zip_url IS NOT NULL)',
    [id],
  );
  if (!rows[0]) return new Response('Arquivo não encontrado.', { status: 404 });
  if (rows[0].zip_url) return Response.redirect(rows[0].zip_url, 302);
  const safeName = rows[0].zip_name.replace(/[^\w.\- ]/g, '_');
  return new Response(rows[0].zip_data, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${safeName}"`,
      'Content-Length': String(rows[0].zip_data.length),
    },
  });
}
