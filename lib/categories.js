export const CATEGORIES = [
  { slug: 'geral', name: 'Geral', icon: '💬', hint: 'Conversa livre da comunidade' },
  { slug: 'prompts', name: 'Prompts', icon: '✍️', hint: 'Prompts que funcionam, pra copiar e usar' },
  { slug: 'skills', name: 'Skills', icon: '🧩', hint: 'Skills em ZIP pra baixar e instalar' },
  { slug: 'ideias', name: 'Ideias', icon: '💡', hint: 'Ideias de projetos e melhorias' },
  { slug: 'projetos', name: 'Projetos', icon: '🚀', hint: 'Mostre o que você está construindo' },
  { slug: 'duvidas', name: 'Dúvidas e ajuda', icon: '🆘', hint: 'Pergunte e ajude quem está travado' },
  { slug: 'feedback', name: 'Feedback', icon: '⭐', hint: 'O que melhorar na comunidade' },
];

export function categoryName(slug) {
  return CATEGORIES.find((c) => c.slug === slug)?.name || slug;
}
