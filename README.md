# Comunidade do Grupo — IA em foco (versão Vercel)

Fórum da comunidade do grupo de WhatsApp **IA em foco**, hospedado fora do Muse,
na sua conta da Vercel. Nada se perde nas mensagens: prompts, skills, ideias e
projetos ficam guardados e organizados.

## O que o fórum tem

- **7 categorias**: Geral, Prompts, Skills, Ideias, Projetos, Dúvidas e ajuda, Feedback
- **Tópicos com respostas**, curtidas ❤️, contagem de visualizações 👁️ e **busca** 🔎
- **Skills em ZIP**: subir arquivo `.zip` de até **10 MB** e baixar com um toque
- **Membros com perfil**: nome, apelido, bio ("o que você faz/curte"), tópicos e respostas
- **Botão do grupo no WhatsApp**
- **Dono (você)**: pode **fixar** tópicos no topo e **apagar** tópicos, respostas e membros

## Usuário e senha (backend de verdade)

Quem quiser **participar precisa ter usuário e senha**:

- Cadastro com **apelido + nome + senha**. A senha **nunca é guardada em texto puro**:
  ela é salva com hash seguro (bcrypt), nem o dono consegue ver a senha de ninguém.
- Depois de entrar, a pessoa fica logada por **30 dias** (sessão protegida em cookie).
- **Só membro logado** pode criar tópico, responder, curtir e subir ZIP.
  Isso é conferido no servidor, não só na tela.
- **Leitura é pública** (escolha nossa): qualquer pessoa com o link pode ler os
  tópicos e baixar as skills, mas para participar precisa se cadastrar.
  Isso ajuda o grupo a crescer, porque quem recebe o link já vê o conteúdo.

## Como funciona por dentro (resumo)

| Peça | O que é | Custo |
|---|---|---|
| **Next.js** | O site/fórum em si (telas + servidor) | Grátis |
| **Vercel** | Onde o site fica hospedado | Grátis (plano Hobby) |
| **Neon (Postgres)** | Banco de dados: usuários, tópicos, respostas, curtidas | Grátis |
| **Vercel Blob** | Guarda os arquivos ZIP das skills (até 10 MB) | Grátis (cota do plano Hobby) |

As tabelas do banco são criadas **sozinhas** na primeira visita. Você não precisa
rodar nenhum comando de banco de dados.

---

# Passo a passo para colocar no ar

São 4 etapas: **1)** subir o código no GitHub, **2)** importar na Vercel,
**3)** criar o banco e o armazenamento de ZIP, **4)** preencher as variáveis e publicar.
Reserve uns 15 minutos, com calma.

## Etapa 1 — Subir o código no GitHub

1. Entre em [github.com](https://github.com) com a sua conta.
2. Toque em **+** (canto superior) → **New repository**.
3. Nome do repositório: `comunidade-do-grupo`. Deixe **Public** ou **Private**
   (tanto faz para a Vercel). Toque em **Create repository**.
4. Na página do repositório vazio, toque em **uploading an existing file**.
5. Arraste **todos os arquivos e pastas** desta pasta (`comunidade-grupo-vercel`)
   para a área de upload — **menos** as pastas `node_modules` e `.next`, se existirem
   (elas são pesadas e a Vercel recria sozinha).
6. Toque em **Commit changes** e espere terminar.

> Dica: se o upload pelo navegador travar com muitas pastas, peça ajuda ao Sam —
> ele pode preparar um ZIP do projeto ou guiar pelo computador.

## Etapa 2 — Importar na Vercel

1. Entre em [vercel.com](https://vercel.com) (login com GitHub, como você já fez).
2. Toque em **Add New...** → **Project**.
3. Encontre o repositório `comunidade-do-grupo` e toque em **Import**.
4. **Não toque em nenhuma configuração de build** — a Vercel reconhece o Next.js sozinha.
5. **Antes de tocar em Deploy**, faça a Etapa 3 e a 4 abaixo (banco + variáveis).
   Se já tiver publicado, sem problema: depois de preencher as variáveis é só
   fazer **Redeploy** (Etapa 5).

## Etapa 3 — Criar o banco de dados e o armazenamento de ZIP

Dentro do projeto na Vercel, aba **Storage**:

### 3a. Banco de dados (Neon Postgres)

1. **Storage** → **Create Database** → escolha **Neon** (Postgres) → **Continue**.
2. Dê um nome, ex.: `comunidade-db`, escolha a região mais perto (ex.: São Paulo,
   se aparecer) e confirme no plano **Free**.
3. Quando perguntar, **conecte ao projeto** `comunidade-do-grupo`.
   A Vercel cria sozinha a variável `DATABASE_URL` — você não precisa copiar nada.

### 3b. Armazenamento dos ZIPs (Vercel Blob)

1. **Storage** → **Create** → **Blob** → dê um nome, ex.: `skills-zip`.
2. **Conecte ao projeto**. A Vercel cria sozinha a variável `BLOB_READ_WRITE_TOKEN`.

> Sem o Blob, o fórum funciona, mas ZIP acima de 4 MB não sobe.
> Com o Blob, sobe até 10 MB. Vale criar — é grátis e leva 1 minuto.

## Etapa 4 — Variáveis de ambiente (as "senhas do site")

No projeto da Vercel: **Settings** → **Environment Variables**.
Adicione estas três (a `DATABASE_URL` e a `BLOB_READ_WRITE_TOKEN` já vieram da Etapa 3):

| Nome | O que colocar | Exemplo |
|---|---|---|
| `AUTH_SECRET` | Uma frase secreta longa inventada por você (mínimo 32 caracteres). Protege o login dos membros. **Não compartilhe com ninguém.** | `minha-comunidade-ia-em-foco-2026-segredo` |
| `ADMIN_NICKNAME` | **Seu apelido de dono**, em letras minúsculas, sem espaços. É o apelido que você vai usar ao se cadastrar no fórum. | `marcelo` |
| `NEXT_PUBLIC_WHATSAPP_GROUP_URL` | O link de convite do grupo IA em foco no WhatsApp. | `https://chat.whatsapp.com/XXXX` |

Para cada uma: escreva o **Name**, cole o **Value**, deixe marcados
Production/Preview/Development e toque em **Save**.

⚠️ Nunca coloque senha de verdade (do GitHub, do e-mail, do banco) em conversa,
nem neste README. Variável de ambiente é o lugar certo e seguro.

## Etapa 5 — Publicar

1. Se ainda não publicou: volte à tela de importação e toque em **Deploy**.
2. Se já tinha publicado antes das variáveis: aba **Deployments** → nos três pontinhos
   do último deploy → **Redeploy**.
3. Espere 1–2 minutos. A Vercel mostra o endereço do site, algo como
   `comunidade-do-grupo.vercel.app`. Esse é o link para compartilhar no grupo! 🎉

## Etapa 6 — Virar o dono e abrir a comunidade

1. Abra o link do site e toque em **Entrar / Cadastrar** → **Cadastre-se**.
2. Use **exatamente o apelido** que você colocou em `ADMIN_NICKNAME` (ex.: `marcelo`),
   seu nome e uma senha nova só para o fórum.
3. Pronto: você entra como **dono** 👑 — pode fixar e apagar tópicos/respostas/membros.
   (Se você se cadastrar antes de configurar o `ADMIN_NICKNAME`, não tem problema:
   ao fazer login de novo depois de configurar, o site te promove a dono sozinho.)
4. Crie os tópicos de boas-vindas (Geral), como compartilhar skill (Skills) e
   pedidos de ideias (Feedback), fixe os importantes e cole o link no **IA em foco**.

---

## Perguntas rápidas

**Quanto custa?** Nada no plano gratuito: Vercel Hobby + Neon Free + Blob na cota
grátis atendem uma comunidade desse tamanho com folga.

**Esqueci minha senha do fórum, e agora?** Por segurança não há "recuperar senha"
automático (não pedimos e-mail). Se um membro esquecer, o dono apaga o perfil dele
na área de Membros e ele se cadastra de novo. Guarde sua senha de dono no cofre seguro.

**Posso mudar o nome/categorias depois?** Pode — peça ao Sam. As categorias ficam
num arquivo só (`lib/categories.js`) e qualquer mudança é rápida. Depois de mudar o
código no GitHub, a Vercel publica sozinha a nova versão.

**E o Hub por Categorias?** Quando quiser, este fórum vira uma das caixas do Hub:
é só colocar o link da Vercel dentro da categoria certa. O acesso continua sendo
o login do próprio fórum.

## Para quem for mexer no código

```bash
npm install
cp .env.example .env.local   # preencha DATABASE_URL, AUTH_SECRET, ADMIN_NICKNAME
npm run dev                  # http://localhost:3000
```

Estrutura: `app/page.js` (telas do fórum), `app/api/` (servidor: auth, topics,
members, download, blob-upload), `lib/db.js` (banco + criação das tabelas),
`lib/auth.js` (sessão), `lib/categories.js` (categorias).
