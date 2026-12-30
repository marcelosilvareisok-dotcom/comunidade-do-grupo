import { handleUpload } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Permite o navegador enviar o ZIP direto para o Vercel Blob (até 10 MB),
// sem passar pelo limite de tamanho das funções da Vercel.
// Só funciona se o Blob estiver criado no projeto (BLOB_READ_WRITE_TOKEN);
// sem ele, o site usa o envio comum pelo servidor (arquivos menores).
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const me = await currentUser();
        if (!me) throw new Error('Faça login para enviar arquivos.');
        return {
          allowedContentTypes: ['application/zip', 'application/x-zip-compressed'],
          maximumSizeInBytes: 10 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(jsonResponse);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
