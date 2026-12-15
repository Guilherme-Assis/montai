# Montaí · ambiente de desenvolvimento

Abra a pasta que contém este README no VS Code. Com Docker e a extensão Dev Containers, execute **Dev Containers: Reopen in Container**. A instalação automática usa npm ci. Na primeira abertura é preciso internet. Para executar diretamente no Windows ou macOS, use Node.js 24 e rode npm ci nesta pasta.

## Comandos na raiz

- `npm test` verifica as regras do montador.
- `npm run dev` serve a referência HTML em http://127.0.0.1:4173. A referência é independente da tela React Native. Também abre offline por duplo clique.
- `npm run kiosk` inicia o Metro para desenvolvimento nativo. Use um cliente de desenvolvimento compatível com Expo SDK 54. Se o dispositivo não alcançar o contêiner pela rede, rode o Metro no host após instalar as dependências no host.
- Para verificar o empacotamento, entre em apps/kiosk e execute `npx expo export --platform all`. A pasta dist contém os bundles JS e recursos. A instalação em aparelhos exige uma compilação nativa ou cliente compatível.

## Onde editar

- apps/kiosk/App.js contém a tela piloto da Don Burgueria e as dimensões das camadas.
- apps/kiosk/assets contém os dez PNGs. O molho é ilustrativo.
- packages/builder/index.js contém receitas e regras locais. A segunda carne depende da primeira.
- reference mantém a versão web aprovada.

Teste manual sugerido em celular e tablet vertical — abra Corleone, separe as camadas, retire a carne, recoloque a segunda, restaure e troque para Rizzuto. Confira o alinhamento da cebola e o toque em cada controle.

A primeira versão não processa vendas. O ambiente não inclui emulador, credenciais ou infraestrutura de produção.
