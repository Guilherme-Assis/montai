# Montaí · ambiente de desenvolvimento

Abra a pasta que contém este README no VS Code. Com Docker e a extensão Dev Containers, execute **Dev Containers: Reopen in Container**. A instalação automática usa npm ci. Na primeira abertura é preciso internet. Para executar diretamente no Windows ou macOS, use Node.js 24 e rode npm ci nesta pasta.

## Comandos na raiz

- `npm test` verifica as regras do montador.
- `npm run dev` serve o montador livre em http://127.0.0.1:4173. O index.html também abre offline mantendo as pastas do projeto.
- `npm run kiosk` inicia o Metro para desenvolvimento nativo. Use um cliente de desenvolvimento compatível com Expo SDK 54. Se o dispositivo não alcançar o contêiner pela rede, rode o Metro no host após instalar as dependências no host.
- Para verificar o empacotamento, entre em apps/kiosk e execute `npx expo export --platform all`. A pasta dist contém os bundles JS e recursos. A instalação em aparelhos exige uma compilação nativa ou cliente compatível.

## Onde editar

- apps/kiosk/App.js contém a tela do Montaí.
- apps/kiosk/assets contém 33 PNGs. O molho é ilustrativo.
- packages/builder/index.js compartilha catálogo, regras e posições entre web e React Native.
- reference mantém a versão web aprovada.

Teste manual em celular e tablet vertical — comece com a pedra vazia, adicione base, carne, cheddar, outra carne e topo. Separe, retire uma carne, desfaça e limpe. Os recheios seguem a ordem de inclusão. A seleção de uma metade do pão ajusta a outra ao mesmo tipo. Cada metade é única. Se houver base sem topo, o fechamento automático vem marcado e seu preço já entra no total. Desmarque para manter o lanche aberto. O carrinho é local e se perde ao recarregar o app ou a página.

A primeira versão não processa vendas. O ambiente não inclui emulador, credenciais ou infraestrutura de produção.
