# Banco de desenvolvimento

Um projeto Supabase separado, só para testes, com a mesma estrutura da produção e sem os dados dela.

## Ordem de uso (uma vez)

1. **Montar o banco:** no projeto de DESENVOLVIMENTO novo e vazio, cole `montar_banco_dev.sql` inteiro no SQL Editor e rode uma vez. Se o banco já tiver tabelas, a trava cancela tudo. Nunca rode esse arquivo na produção.
2. **Configurar o login** no painel do projeto novo:
   - Google com um cliente OAuth próprio para o desenvolvimento;
   - Site URL `http://localhost:3000`;
   - Redirect URL `http://localhost:3000/auth/callback`;
   - "Allow new users to sign up" ligado.
3. **Comparar:** rode `comparar_estrutura.sql` na produção e no desenvolvimento. Cada grupo tem de dar a mesma quantidade e a mesma impressão; só a versão do Postgres pode ser diferente.
4. **Ligar o app ao desenvolvimento:** crie na raiz do projeto o arquivo `.env.development.local` com `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` do projeto de desenvolvimento.
   - O `npm run dev` passa a usar o desenvolvimento.
   - O `npm run build` e o `npm run start` continuam usando o `.env.local`, que é o da produção.
   - O arquivo não vai para o Git (`.env*` está no `.gitignore`).
   - Para o `dev` voltar a usar a produção, renomeie ou apague esse arquivo.

## Regra para migrations novas

Toda migration nova roda **primeiro no desenvolvimento**, é testada lá e só depois roda na produção.

## Como atualizar `montar_banco_dev.sql`

Quando uma migration nova for aprovada e criada em `supabase/migrations/`:

1. No fim de `montar_banco_dev.sql`, logo antes da linha `-- FIM DA MONTAGEM`, cole o separador

   ```sql
   -- #####################################################################
   -- ARQUIVO: supabase/migrations/<nome da migration nova>.sql
   -- #####################################################################
   ```

   e, depois dele, o conteúdo da migration sem alterar nada.
2. Troque os `begin;` e `commit;` soltos da migration nova pelo comentário usado nas outras: `-- (begin; deste arquivo removido: a montagem roda numa transação só)`.
3. Atualize no cabeçalho a linha "gerado a partir de supabase/migrations/ até ...".
4. Se a migration nova criar algo que a comparação não cobre (outro esquema, outro bucket), acrescente o grupo em `comparar_estrutura.sql`.

O projeto de desenvolvimento que já existe NÃO é montado de novo: nele roda só a migration nova, como na produção.
