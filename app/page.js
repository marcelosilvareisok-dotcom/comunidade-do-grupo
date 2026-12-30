'use client';

import { useCallback, useEffect, useState } from 'react';
import { CATEGORIES, categoryName } from '@/lib/categories';

const WHATSAPP_URL = process.env.NEXT_PUBLIC_WHATSAPP_GROUP_URL || '';

const SHARE_MESSAGE =
  'Pessoal, criei nossa comunidade num site pra nada se perder nas mensagens 🙏 ' +
  'É um fórum com categorias (geral, prompts, skills em ZIP pra baixar, ideias, ' +
  'projetos, dúvidas e feedback), membros com usuário e senha, tópicos e respostas. ' +
  'O grupo aqui continua nosso ponto seguro. Se vocês têm interesse, entrem aqui e ' +
  'vamos desenvolvendo juntos: ';

function shareOnWhatsApp() {
  const text = SHARE_MESSAGE + window.location.origin;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

function dataFmt(iso) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}
function tamanho(bytes) {
  if (!bytes) return '';
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function Home() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('forum'); // forum | topic | members | member | auth | new
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [topics, setTopics] = useState([]);
  const [topic, setTopic] = useState(null);
  const [replies, setReplies] = useState([]);
  const [members, setMembers] = useState([]);
  const [member, setMember] = useState(null);
  const [memberTopics, setMemberTopics] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadTopics = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search.trim()) params.set('q', search.trim());
    const res = await fetch(`/api/topics?${params}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setError(data.error || 'Não consegui carregar os tópicos.');
    else { setError(''); setTopics(data.topics || []); }
    setLoading(false);
  }, [category, search]);

  useEffect(() => {
    fetch('/api/auth').then((r) => r.json()).then((d) => setUser(d.user)).catch(() => {});
  }, []);
  useEffect(() => { if (view === 'forum') loadTopics(); }, [view, loadTopics]);

  async function openTopic(id) {
    const res = await fetch(`/api/topics/${id}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || 'Erro ao abrir o tópico.'); return; }
    setTopic(data.topic); setReplies(data.replies || []); setView('topic');
    window.scrollTo(0, 0);
  }

  async function openMembers() {
    const res = await fetch('/api/members');
    const data = await res.json().catch(() => ({}));
    if (res.ok) setMembers(data.members || []);
    setView('members'); window.scrollTo(0, 0);
  }

  async function openMember(id) {
    const res = await fetch(`/api/members/${id}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || 'Erro ao abrir o perfil.'); return; }
    setMember(data.member); setMemberTopics(data.topics || []); setView('member');
    window.scrollTo(0, 0);
  }

  async function logout() {
    await fetch('/api/auth', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    setUser(null); setView('forum');
  }

  return (
    <>
      <header className="topo">
        <h1>🤖 Comunidade do Grupo</h1>
        <p>IA em foco — prompts, skills, ideias e projetos guardados, sem se perder nas mensagens.</p>
      </header>
      <main>
        <div className="barra">
          <button className="secundario" onClick={() => setView('forum')}>🏠 Fórum</button>
          <button className="secundario" onClick={openMembers}>👥 Membros</button>
          {WHATSAPP_URL && (
            <a className="botao whats" href={WHATSAPP_URL} target="_blank" rel="noreferrer">
              💬 Grupo no WhatsApp
            </a>
          )}
          <button className="whats" onClick={shareOnWhatsApp}>
            📲 Compartilhar no WhatsApp
          </button>
          <span className="espaco" />
          {user ? (
            <>
              <span className="meta">Olá, <strong>{user.displayName}</strong>{user.isAdmin ? ' (dono)' : ''}</span>
              <button onClick={() => setView('new')}>➕ Novo tópico</button>
              <button className="secundario" onClick={logout}>Sair</button>
            </>
          ) : (
            <button onClick={() => setView('auth')}>Entrar / Cadastrar</button>
          )}
        </div>

        {error && <div className="erro">{error}</div>}

        {view === 'forum' && (
          <>
            <input
              type="search" placeholder="🔎 Buscar tópicos, prompts, arquivos ZIP..."
              value={search} onChange={(e) => setSearch(e.target.value)}
            />
            <div className="categorias">
              <button className={!category ? 'ativa' : ''} onClick={() => setCategory('')}>
                📌 Todas
              </button>
              {CATEGORIES.map((c) => (
                <button key={c.slug} className={category === c.slug ? 'ativa' : ''}
                  onClick={() => setCategory(c.slug)}>
                  {c.icon} {c.name}
                </button>
              ))}
            </div>
            {category && (
              <p className="meta">{CATEGORIES.find((c) => c.slug === category)?.hint}</p>
            )}
            {loading && <p className="meta">Carregando...</p>}
            {!loading && topics.length === 0 && (
              <div className="cartao">
                <h3>Nenhum tópico aqui ainda 🌱</h3>
                <p>Seja o primeiro: {user ? 'toque em “Novo tópico”.' : 'cadastre-se e crie o primeiro tópico.'}</p>
              </div>
            )}
            {topics.map((t) => (
              <article key={t.id} className="cartao topico" onClick={() => openTopic(t.id)}>
                <span className="selo">{categoryName(t.category)}</span>{' '}
                {t.pinned && <span className="selo fixo">📌 Fixado</span>}{' '}
                {t.zip_name && <span className="selo zip">🧩 ZIP pra baixar</span>}
                <h3>{t.title}</h3>
                <p className="meta">
                  por <strong>{t.display_name}</strong> (@{t.nickname}) · {dataFmt(t.created_at)} ·{' '}
                  💬 {t.reply_count} respostas · ❤️ {t.like_count} · 👁️ {t.views}
                </p>
              </article>
            ))}
          </>
        )}

        {view === 'topic' && topic && (
          <TopicView
            topic={topic} replies={replies} user={user}
            onBack={() => setView('forum')}
            onReload={() => openTopic(topic.id)}
            onMember={openMember}
            onDeleted={() => setView('forum')}
            onNeedAuth={() => setView('auth')}
          />
        )}

        {view === 'members' && (
          <>
            <h2>👥 Membros ({members.length})</h2>
            <div className="membros">
              {members.map((m) => (
                <div key={m.id} className="cartao topico" onClick={() => openMember(m.id)}>
                  <div className="linha-membro">
                    <span className="avatar">{m.display_name.charAt(0).toUpperCase()}</span>
                    <div>
                      <strong>{m.display_name}</strong>{m.is_admin ? ' 👑' : ''}<br />
                      <span className="meta">@{m.nickname}</span>
                    </div>
                  </div>
                  {m.bio && <p className="meta">{m.bio}</p>}
                  <p className="meta">📌 {m.topic_count} tópicos · 💬 {m.reply_count} respostas</p>
                </div>
              ))}
            </div>
          </>
        )}

        {view === 'member' && member && (
          <>
            <button className="secundario" onClick={openMembers}>← Voltar aos membros</button>
            <div className="cartao">
              <div className="linha-membro">
                <span className="avatar">{member.display_name.charAt(0).toUpperCase()}</span>
                <div>
                  <h2 style={{ margin: 0 }}>{member.display_name}{member.is_admin ? ' 👑 dono' : ''}</h2>
                  <span className="meta">@{member.nickname} · membro desde {dataFmt(member.created_at)}</span>
                </div>
              </div>
              {member.bio && <p className="corpo">{member.bio}</p>}
              <p className="meta">📌 {member.topic_count} tópicos · 💬 {member.reply_count} respostas</p>
              {user?.isAdmin && member.id !== user.id && (
                <div className="acoes">
                  <button className="perigo" onClick={async () => {
                    if (!confirm(`Apagar o perfil de ${member.display_name} e tudo que ele postou?`)) return;
                    await fetch(`/api/members/${member.id}`, { method: 'DELETE' });
                    openMembers();
                  }}>Apagar este membro</button>
                </div>
              )}
            </div>
            <h3>Tópicos de {member.display_name}</h3>
            {memberTopics.length === 0 && <p className="meta">Nenhum tópico ainda.</p>}
            {memberTopics.map((t) => (
              <article key={t.id} className="cartao topico" onClick={() => openTopic(t.id)}>
                <span className="selo">{categoryName(t.category)}</span>{' '}
                {t.zip_name && <span className="selo zip">🧩 ZIP</span>}
                <h3>{t.title}</h3>
                <p className="meta">{dataFmt(t.created_at)} · 👁️ {t.views}</p>
              </article>
            ))}
          </>
        )}

        {view === 'auth' && (
          <AuthForm onDone={async () => {
            const res = await fetch('/api/auth');
            const data = await res.json().catch(() => ({}));
            setUser(data.user); setView('forum');
          }} />
        )}

        {view === 'new' && (
          <NewTopic
            initialCategory={category || 'geral'}
            onCancel={() => setView('forum')}
            onCreated={(id) => openTopic(id)}
          />
        )}

        <p className="meta" style={{ textAlign: 'center', marginTop: 32 }}>
          Comunidade do Grupo · IA em foco · criado por Marcelo da Silva Reis
        </p>
      </main>
    </>
  );
}

function TopicView({ topic, replies, user, onBack, onReload, onMember, onDeleted, onNeedAuth }) {
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function act(fn) {
    setBusy(true); setError('');
    try { await fn(); } catch { setError('Algo deu errado. Tente de novo.'); }
    setBusy(false);
  }

  return (
    <>
      <button className="secundario" onClick={onBack}>← Voltar ao fórum</button>
      <article className="cartao">
        <span className="selo">{categoryName(topic.category)}</span>{' '}
        {topic.pinned && <span className="selo fixo">📌 Fixado</span>}
        <h2>{topic.title}</h2>
        <p className="meta">
          por{' '}
          <a href="#" onClick={(e) => { e.preventDefault(); onMember(topic.author_id); }}>
            <strong>{topic.display_name}</strong>
          </a>{' '}
          (@{topic.nickname}) · {dataFmt(topic.created_at)} · 👁️ {topic.views}
        </p>
        <p className="corpo">{topic.body}</p>
        {topic.zip_name && (
          <div className="zip-caixa">
            <div>
              <strong>🧩 {topic.zip_name}</strong><br />
              <span className="meta">{tamanho(topic.zip_size)} · arquivo ZIP da skill</span>
            </div>
            <a className="botao" href={`/api/download/${topic.id}`}>⬇️ Baixar ZIP</a>
          </div>
        )}
        <div className="acoes">
          <button className="secundario" disabled={busy} onClick={() => act(async () => {
            if (!user) { onNeedAuth(); return; }
            await fetch(`/api/topics/${topic.id}/like`, { method: 'POST' });
            onReload();
          })}>
            {topic.liked_by_me ? '❤️' : '🤍'} {topic.like_count} curtidas
          </button>
          {user?.isAdmin && (
            <button className="secundario" disabled={busy} onClick={() => act(async () => {
              await fetch(`/api/topics/${topic.id}`, {
                method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pinned: !topic.pinned }),
              });
              onReload();
            })}>{topic.pinned ? 'Desfixar' : '📌 Fixar no topo'}</button>
          )}
          {user && (user.id === topic.author_id || user.isAdmin) && (
            <button className="perigo" disabled={busy} onClick={() => act(async () => {
              if (!confirm('Apagar este tópico e as respostas?')) return;
              await fetch(`/api/topics/${topic.id}`, { method: 'DELETE' });
              onDeleted();
            })}>Apagar tópico</button>
          )}
        </div>
        {error && <div className="erro">{error}</div>}
      </article>

      <h3>💬 Respostas ({replies.length})</h3>
      {replies.map((r) => (
        <div key={r.id} className="cartao">
          <p className="meta">
            <a href="#" onClick={(e) => { e.preventDefault(); onMember(r.author_id); }}>
              <strong>{r.display_name}</strong>
            </a>{' '}
            (@{r.nickname}) · {dataFmt(r.created_at)}
          </p>
          <p className="corpo">{r.body}</p>
          {user && (user.id === r.author_id || user.isAdmin) && (
            <div className="acoes">
              <button className="secundario" disabled={busy} onClick={() => act(async () => {
                if (!confirm('Apagar esta resposta?')) return;
                await fetch(`/api/topics/${topic.id}/replies`, {
                  method: 'DELETE', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ replyId: r.id }),
                });
                onReload();
              })}>Apagar resposta</button>
            </div>
          )}
        </div>
      ))}

      <div className="cartao">
        {user ? (
          <>
            <label htmlFor="resposta">Sua resposta</label>
            <textarea id="resposta" rows={4} value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Escreva com respeito, ajude a comunidade 🙏" />
            <button disabled={busy || !reply.trim()} onClick={() => act(async () => {
              const res = await fetch(`/api/topics/${topic.id}/replies`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ body: reply }),
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) { setError(data.error || 'Erro ao responder.'); return; }
              setReply(''); onReload();
            })}>Enviar resposta</button>
          </>
        ) : (
          <p>Para responder e curtir, <button onClick={onNeedAuth}>entre ou cadastre-se</button></p>
        )}
      </div>
    </>
  );
}

function AuthForm({ onDone }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ nickname: '', displayName: '', bio: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    const res = await fetch('/api/auth', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: mode, ...form }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error || 'Algo deu errado.'); return; }
    onDone();
  }

  return (
    <form className="cartao" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Entrar na comunidade' : 'Criar minha conta'}</h2>
      {error && <div className="erro">{error}</div>}
      <label htmlFor="apelido">Apelido (sem espaços, ex.: marcelo)</label>
      <input id="apelido" value={form.nickname} onChange={set('nickname')} required
        autoCapitalize="none" autoComplete="username" />
      {mode === 'register' && (
        <>
          <label htmlFor="nome">Seu nome (como aparece no fórum)</label>
          <input id="nome" value={form.displayName} onChange={set('displayName')} />
          <label htmlFor="bio">O que você faz / curte (opcional)</label>
          <input id="bio" value={form.bio} onChange={set('bio')}
            placeholder="Ex.: crio vídeos com IA, estudo concursos..." />
        </>
      )}
      <label htmlFor="senha">Senha</label>
      <input id="senha" type="password" value={form.password} onChange={set('password')}
        required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
      <button type="submit" disabled={busy} style={{ width: '100%' }}>
        {busy ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Cadastrar e entrar'}
      </button>
      <p className="meta" style={{ textAlign: 'center' }}>
        {mode === 'login' ? (
          <>Ainda não tem conta?{' '}
            <a href="#" onClick={(e) => { e.preventDefault(); setMode('register'); }}>Cadastre-se</a></>
        ) : (
          <>Já tem conta?{' '}
            <a href="#" onClick={(e) => { e.preventDefault(); setMode('login'); }}>Faça login</a></>
        )}
      </p>
    </form>
  );
}

function NewTopic({ initialCategory, onCancel, onCreated }) {
  const [category, setCategory] = useState(initialCategory);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [zip, setZip] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    if (zip && zip.size > 10 * 1024 * 1024) {
      setError('O ZIP pode ter no máximo 10 MB.'); setBusy(false); return;
    }
    const form = new FormData();
    form.set('category', category);
    form.set('title', title);
    form.set('body', body);
    if (zip) {
      // Tenta enviar direto ao Vercel Blob (aguenta até 10 MB).
      // Se o Blob não estiver criado no projeto, envia pelo servidor.
      let sentToBlob = false;
      try {
        const { upload } = await import('@vercel/blob/client');
        const blob = await upload(zip.name, zip, {
          access: 'public',
          handleUploadUrl: '/api/blob-upload',
        });
        form.set('zipUrl', blob.url);
        form.set('zipName', zip.name);
        form.set('zipSize', String(zip.size));
        sentToBlob = true;
      } catch {
        sentToBlob = false;
      }
      if (!sentToBlob) {
        if (zip.size > 4 * 1024 * 1024) {
          setError('ZIP acima de 4 MB precisa do Vercel Blob criado no projeto (veja o README).');
          setBusy(false);
          return;
        }
        form.set('zip', zip);
      }
    }
    const res = await fetch('/api/topics', { method: 'POST', body: form });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error || 'Erro ao publicar.'); return; }
    onCreated(data.id);
  }

  return (
    <form className="cartao" onSubmit={submit}>
      <h2>{category === 'skills' ? '🧩 Subir uma skill' : '➕ Novo tópico'}</h2>
      {error && <div className="erro">{error}</div>}
      <label htmlFor="categoria">Categoria</label>
      <select id="categoria" value={category} onChange={(e) => setCategory(e.target.value)}>
        {CATEGORIES.map((c) => (
          <option key={c.slug} value={c.slug}>{c.icon} {c.name}</option>
        ))}
      </select>
      <label htmlFor="titulo">Título</label>
      <input id="titulo" value={title} onChange={(e) => setTitle(e.target.value)}
        required maxLength={160}
        placeholder={category === 'skills' ? 'Nome da skill' : 'Resuma em uma frase'} />
      <label htmlFor="texto">
        {category === 'skills' ? 'O que essa skill faz? Como instala/usa?' : 'Texto do tópico'}
      </label>
      <textarea id="texto" rows={7} value={body} onChange={(e) => setBody(e.target.value)}
        placeholder="Conte os detalhes. Se for prompt, cole o prompt completo aqui pra galera copiar." />
      <label htmlFor="zip">
        Arquivo ZIP {category === 'skills' ? '(obrigatório, até 10 MB)' : '(opcional, até 10 MB)'}
      </label>
      <input id="zip" type="file" accept=".zip,application/zip"
        onChange={(e) => setZip(e.target.files?.[0] || null)} />
      <div className="acoes">
        <button type="submit" disabled={busy}>{busy ? 'Publicando...' : 'Publicar tópico'}</button>
        <button type="button" className="secundario" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
