# Montaí · ambiente de desenvolvimento

Abra a pasta que contém este README no VS Code. Com Docker e a extensão Dev Containers, execute **Dev Containers: Reopen in Container**. A instalação automática usa npm ci. Na primeira abertura é preciso internet. Para executar diretamente no Windows ou macOS, use Node.js 24 e rode npm ci nesta pasta.

## Comandos na raiz

- `npm test` verifica as regras do montador.
- `npm run dev` serve o montador livre em http://127.0.0.1:4173. O catálogo requer conexão com a internet.
- `npm run kiosk` inicia o Metro para desenvolvimento nativo. Use um cliente de desenvolvimento compatível com Expo SDK 54. Se o dispositivo não alcançar o contêiner pela rede, rode o Metro no host após instalar as dependências no host.
- Para verificar o empacotamento, entre em apps/kiosk e execute `npx expo export --platform all`. A pasta dist contém os bundles JS e recursos. A instalação em aparelhos exige uma compilação nativa ou cliente compatível.

## Onde editar

- apps/kiosk/App.js contém a tela do Montaí.
- apps/kiosk/assets contém 33 PNGs. O molho é ilustrativo.
- packages/builder/index.js compartilha catálogo, regras e posições entre web e React Native.
- reference mantém a versão web aprovada.

Teste manual em celular e tablet vertical — toque para começar, selecione o consumo e, com a pedra vazia, adicione base, carne, cheddar, outra carne e topo. Separe, retire uma carne, desfaça e limpe. Os recheios seguem a ordem de inclusão. A seleção de uma metade do pão ajusta a outra ao mesmo tipo. Cada metade é única. Se houver base sem topo, o fechamento automático vem marcado e seu preço já entra no total. Desmarque para manter o lanche aberto. O carrinho é local e se perde ao recarregar o app ou a página.

A primeira versão não processa vendas. O ambiente não inclui emulador, credenciais ou infraestrutura de produção.

## Carrinho e pedidos de demonstração

Escolha o consumo, monte o lanche e adicione ao carrinho. Os acompanhamentos e as bebidas são opcionais e valem para o pedido inteiro. O carrinho permite remover itens, voltar à montagem, alterar o consumo e cancelar o pedido.

Os meios disponíveis vêm de restaurants.payment_methods. Por padrão, Pix e cartão permitem simular aprovação ou falha. A opção Caixa emite uma senha pendente. Nenhum pedido chega à cozinha, impressora ou instituição financeira.

O Supabase gera a senha ao gravar o pedido e suas linhas. As simulações aprovadas e o caixa gravam pedidos de teste pendentes. Falhas simuladas não enviam pedidos. A sessão é limpa após 90 segundos sem interação ou 20 segundos na tela de senha. Para testar, adicione um lanche, simule uma falha, troque para caixa e confirme a senha pendente. Comece outro pedido e confira o carrinho vazio.

## Painel de pedidos

Execute npm run dev e acesse http://127.0.0.1:4173/admin ou abra admin.html. A prévia usa exemplos locais. Para operar, entre com usuário admin ou e-mail de uma conta vinculada. A sessão fica em memória até sair, recarregar ou expirar. Use Alterar senha no primeiro acesso.

Escolha o restaurante e o ambiente. A fila consulta até 100 pedidos abertos em ordem de chegada a cada cinco segundos. O histórico mostra os 100 últimos encerrados por data de criação. A busca por senha filtra os registros carregados. Demonstrações usam demo_stage e não alteram o pagamento real.

Caixa confirma recebimento no balcão e cancela pendências. Cozinha inicia preparo e marca como pronto. Ambos podem entregar. Gerência e proprietário podem fazer todas essas operações. Vendas reais via cartão e Pix aguardam integração com o provedor.

O usuário admin corresponde ao identificador interno admin@montai.invalid, sem recuperação por e-mail. O vínculo global usa o UUID em montai_private.platform_admins, nunca o nome ou os metadados editáveis. Cada nova loja recebe o vínculo owner. Reserve essa conta para administração e use contas individuais na operação. Remover o vínculo global também remove os vínculos owner dessa conta. Execute supabase/tests/admin.sql para testar as permissões em transação com rollback.

## Gestão por restaurante

O login com acesso vinculado mostra as ferramentas disponíveis. A prévia local permanece limitada aos pedidos fictícios. Para criar uma filial, o administrador global escolhe uma loja de origem em Restaurantes e usa Novo restaurante. A cópia tem cardápio, preços e marca próprios, sem equipe ou pedidos herdados. Publicar o menu apenas permite a leitura por slug. Cada novo app e totem ainda precisa ser configurado para a loja correta. A versão distribuída do Montaí continua ligada à Don Burgueria.

Em Cardápio, gerência e proprietário podem pesquisar, alterar preços em reais e pausar itens. Novas camadas reutilizam imagens existentes. As metades de pão têm pareamento fixo e podem ser editadas, sem criação de novos pares. As mudanças chegam ao próximo pedido. Use a versão atualizada do app para exibir novos ingredientes.

Em Equipe, o proprietário autoriza o e-mail e escolhe gerência, caixa ou cozinha. Para usuários novos, a pessoa usa Criar conta, confirma o e-mail no Supabase Auth e entra. O painel não envia convites. Revogar remove apenas o vínculo local. A confirmação por e-mail deve permanecer ligada no Auth. Os testes de isolamento ficam em supabase/tests/management.sql.

## Rotas web

Use npm run dev na raiz. O servidor aceita a raiz e o prefixo /montai/ usado no GitHub Pages. Os links antigos /admin.html e /index.html continuam válidos.

- /, /app/ e /totem/ abrem o início do pedido.
- /consumo/, /montar/, /acompanhamentos/, /bebidas/, /carrinho/, /pagamento/, /confirmacao/ e /senha/ acompanham a sessão. As telas de envio, cancelamento e erro também têm URLs próprias. Ao abrir uma etapa sem sessão, o totem volta ao início. Nenhum pedido é recriado pela URL.
- /admin/ abre o login e /admin/cadastro/ abre o cadastro.
- /admin/pedidos/, /admin/historico/, /admin/cardapio/, /admin/equipe/, /admin/restaurantes/ e /admin/senha/ exigem login. Após autenticação, o painel abre a área solicitada se o perfil permitir.

Para publicar, rode npm test e npm run build:pages. Publique somente o conteúdo de dist/pages na raiz da branch gh-pages. No GitHub Pages, selecione Deploy from a branch, gh-pages e / (root). Ao alterar o app, gere e publique a pasta de novo. O servidor local e a publicação usam o mesmo mapa de páginas e recursos em routes.mjs.

## Sprint 7 • Identidade visual por loja

No painel web, escolha Restaurantes, selecione uma loja e use Editar para configurar logo, cor de destaque, cor de fundo e foto de fundo. Salve e use Pré-visualizar para experimentar o fluxo sem registrar pedidos, mesmo antes de publicar. Em Cardápio, edite uma camada para trocar a foto, ajustar o tamanho de 50% a 140% e deslocar o centro em até 15% nos dois eixos. Prefira PNG transparente para as camadas.

O bucket público montai-media aceita PNG, JPEG e WebP até 3 MiB. O painel limita a 16 megapixels. Só envie imagens de divulgação. Desvincular uma imagem não apaga o objeto. Cada loja tem seu próprio diretório. A cópia inicial de uma loja utiliza as imagens padrão. Gerentes podem enviar fotos de itens e proprietários também podem alterar a identidade visual.

Acesse /loja/identificador/ após publicar o cardápio. O Pages redireciona slugs novos pelo 404.html para /loja/?slug=identificador e restaura a URL. Para Expo, defina EXPO_PUBLIC_MONTAI_STORE com o identificador antes de empacotar. A loja padrão continua sendo don-burgueria. O fluxo de caixa continua em demonstração.

## Protótipo da cozinha

Acesse /cozinha/ para testar com pedidos fictícios. O cronômetro mostra o tempo na etapa atual. Toque no lanche para conferir as camadas. Os controles permitem avançar, desfazer a última ação por cinco segundos, filtrar por consumo e simular novos pedidos. A demonstração salva os pedidos no navegador e não altera o Supabase. Use o botão de reinício para restaurar os exemplos.

No modo Operacional, marque as camadas no cartão ou abra a montagem ampliada. O relógio de cada pedido mede o tempo na etapa atual. Após 5 minutos o relógio fica amarelo. Aos 10 minutos o cartão ganha borda vermelha pulsante, fixa para quem usa movimento reduzido.

O link /cozinha/?modo=tv abre a visão de leitura. As telas giram a cada 10 segundos quando há mais pedidos do que espaço. Use o ícone de som em cada aba para habilitar o aviso de novos pedidos. A demonstração sincroniza abas da mesma origem no mesmo perfil de navegador. Para sincronizar dispositivos, use a entrada autenticada descrita abaixo.

## Cozinha sincronizada

Abra /cozinha/ e /cozinha/?modo=tv em dispositivos separados. Em cada tela, entre como cozinha, gerente ou proprietário. Selecione o mesmo restaurante e ambiente. O login fica em memória e precisa ser feito de novo após recarregar. O SDK do Supabase é carregado do jsDelivr com versão fixa e verificação de integridade.

- Teste sincronizado recebe pedidos de demonstração após Simular recebimento no painel administrativo. A demonstração local continua separada e não consulta o banco.
- Vendas pagas mostra apenas pedidos reais pagos e liberados. A integração não habilita vendas ou pagamentos.
- Os eventos de orders acionam nova leitura do banco. Há reconciliação a cada 30 segundos, consulta a cada 5 segundos sem canal e bloqueio de alterações offline.
- As marcações são salvas por linha e camada. O timer usa a entrada na etapa registrada no banco. Para pedidos antigos sem registro de transição, usa a criação. Entregues mostra as últimas 24 horas. O modo TV é de leitura. Ações sincronizadas não têm desfazer local.
- Rode supabase/tests/kitchen.sql no ambiente de testes para validar a fila, os acessos e a separação de ambientes. A transação termina em rollback.

## Central de aplicações

Abra `/menu/` para acessar atendimento, cozinha, modo TV e administração. O atalho Aplicações nos painéis abre outra aba para preservar o trabalho em andamento. O totem e as páginas de loja ficam sem esse atalho.
