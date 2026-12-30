import './globals.css';

export const metadata = {
  title: 'Comunidade do Grupo — IA em foco',
  description:
    'Fórum da comunidade IA em foco: prompts, skills em ZIP, ideias, projetos, dúvidas e feedback. Nada se perde nas mensagens.',
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
