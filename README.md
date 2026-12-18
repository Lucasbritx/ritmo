# Ritmo

A main e a tag v1.0.0 guardam o HTML original. A branch feat/ritmo-v2 contém o aplicativo React com TypeScript, Vite, Tailwind, botão no padrão shadcn/ui e TanStack Query.

## Desenvolvimento

Use Node 22.14 ou superior. Rode npm ci e npm run dev. Para validar, use npm test e npm run build. Para testar a PWA, use npm run preview e recarregue a página com internet antes de testar offline. O modo local usa localStorage. A sincronização precisa de conexão.

## Dados

A chave ritmo1 é reutilizada na mesma origem. Para migrar de um arquivo HTML aberto diretamente, abra o HTML original no navegador onde registrou os hábitos. No console desse arquivo, execute:

    copy(localStorage.getItem('ritmo1'))

Salve o texto em ritmo.json. Se o resultado for null, verifique o navegador e o caminho do HTML. Em Conta e backup na v2, exporte primeiro os dados existentes e importe o arquivo na conta desejada. A importação substitui o conteúdo. O login mantém os registros locais separados.

## Supabase e Vercel

1. Execute supabase/migrations/202612180001_ritmo.sql no editor SQL do projeto Supabase. Cada usuário tem uma linha protegida por RLS. A revisão evita sobrescrever alterações concorrentes. A tela consulta alterações a cada 30 segundos.
2. Ative Google no Supabase Auth e configure o cliente OAuth do Google com a URL de callback indicada pelo Supabase. Coloque o segredo apenas no provedor do Supabase.
3. Copie .env.example para .env.local e informe URL e chave publicável do projeto. Nunca use service_role no frontend.
4. Na Vercel, use a branch da v2 ou faça merge antes de publicar. Escolha Vite, npm run build e dist. Configure as mesmas duas variáveis e faça o deploy.
5. No Supabase Auth, configure Site URL com o domínio de produção e permita os redirecionamentos para essa origem e http://localhost:5173. Teste o login e o isolamento com duas contas.

## Histórico Git

Se estiver usando o pacote ZIP, o arquivo ritmo.bundle permite restaurar o histórico em outra pasta:

    git clone -b feat/ritmo-v2 ritmo.bundle ritmo-git
    cd ritmo-git
    git branch main origin/main
    git remote set-url origin git@github.com:Lucasbritx/ritmo.git

Para enviar primeiro a v1 e depois a branch de desenvolvimento, sem forçar alterações:

    git push origin main v1.0.0
    git push -u origin feat/ritmo-v2
