# Emprega Nova Hartz — Portal Regional de Empregos

Plataforma web completa de recrutamento e seleção regional para **Nova Hartz – RS** e cidades vizinhas (**Araricá, Sapiranga, Parobé, Campo Bom, Igrejinha e Taquara**).

## Funcionalidades Principais

- **Página Inicial e Busca Inteligente**: Pesquisa por profissão/cargo, cidade, categoria, faixa salarial, tipo de contratação, escolaridade, experiência e distância geográfica real via fórmula de Haversine (com autorização de localização ou cidade de referência).
- **Autenticação e Controle de Acesso (RBAC)**: Cadastro separado para Candidatos e Empresas, login, recuperação de senha, verificação de e-mail, edição de perfil, consentimento LGPD e proteção de rotas privadas.
- **Currículo Completo e Privacidade (LGPD)**: Cadastro de dados pessoais, foto, experiências profissionais, escolaridade, cursos, habilidades, pretensão salarial, disponibilidade, upload de currículo em PDF protegido e controle granular de visibilidade.
- **Painel do Candidato**: Vagas recomendadas por compatibilidade (habilidades, área, escolaridade, cidade e distância), vagas próximas, vagas favoritas, histórico de candidaturas e notificações em tempo real.
- **Painel Empresarial**: Perfil institucional, logotipo, publicação/edição/encerramento/exclusão de vagas, visualização de candidatos, consulta de currículos e PDFs autorizados, atualização de status com notificação automática e métricas de visualizações.
- **Painel Administrativo**: Gestão de candidatos, aprovação e suspensão de empresas, moderação de vagas e expiração automática, consulta de denúncias, gestão de cidades e categorias e estatísticas da plataforma.

## Execução Local Imediata (Full-Stack Express + SQLite)

O projeto já vem pronto para funcionar imediatamente com banco relacional persistente (`emprega_nova_hartz.db`) e upload local protegido de arquivos em `/uploads`:

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

### Credenciais de Demonstração (para testes)
- **Administrador**: `admin@empreganovahartz.com.br` / `AdminNH2026!`
- **Empresa (Exemplo)**: `rh@calcadosvaleverde.demo` / `DemoEmpresa2026!`
- **Candidato (Exemplo)**: `candidato@novahartz.demo` / `DemoCandidato2026!`

> Nota: As vagas e empresas iniciais de exemplo são claramente identificadas como **Demonstração** e separadas das vagas reais publicadas por empresas cadastradas.

## Configuração para Produção com Supabase + Vercel

1. Crie um projeto no [Supabase](https://supabase.com).
2. No **SQL Editor** do Supabase, execute o conteúdo completo de `supabase/schema.sql`.
3. Configure os buckets no **Storage** (`company-logos` público, `profile-avatars` público e `resumes-pdf` privado com políticas RLS para acesso via Signed URL).
4. Configure as variáveis de ambiente no `.env` ou no painel da Vercel:
   - `VITE_SUPABASE_URL`: URL do projeto Supabase
   - `VITE_SUPABASE_ANON_KEY`: Chave pública anon do Supabase
5. Para publicar na Vercel:
   - Conecte o repositório na Vercel.
   - Framework Preset: **Vite** (`npm run build`, output `dist`).
   - Adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em **Environment Variables**.
