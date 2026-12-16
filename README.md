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
