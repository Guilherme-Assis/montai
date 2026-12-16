# Montaí · Supabase

As migrações são a fonte do esquema PostgreSQL. A primeira cria a loja piloto e o catálogo da Sprint 4 com preços de demonstração em centavos. A segunda instala a operação de pedido. A loja e o dispositivo começam desativados. Nenhuma conta administrativa é criada.

## Acesso

Cada restaurante é um tenant. Vincule o UUID verificado do Supabase Auth a memberships por um processo administrativo confiável. O usuário consulta apenas os próprios vínculos e os registros dos restaurantes vinculados. Owner e manager podem atualizar label, price_cents e available. Cashier e kitchen têm leitura. Anon não tem acesso. A chave de serviço fica exclusivamente no servidor.

## Contrato para o backend

Antes da chamada, autentique o dispositivo e derive restaurant_id e kiosk_id do vínculo verificado. Não aceite estes identificadores diretamente do cliente sem validar o vínculo. Use a função submit_kiosk_order com service_role. Passe p_restaurant, p_kiosk, p_request (UUID estável por tentativa lógica), p_mode (here ou takeaway), p_method (pix, card ou cashier) e p_lines.

Exemplo de p_lines para R$ 35,47 no catálogo inicial

```json
[["bottom","beef","cheddar","top"],["sides_1"],["drinks_1"]]
```

Cada array interno é uma unidade. Envie o topo calculado pelo montador quando selecionado. A posição da base corresponde à posição do topo. Os preços são consultados pelo banco e gravados nas linhas. Uma repetição idêntica devolve o pedido existente. O mesmo UUID com conteúdo diferente é rejeitado. A senha é crescente por loja. Não exclua pedidos emitidos, registre cancelamentos.

O pedido nasce pendente. A confirmação por caixa ou provedor e a integração com cozinha ainda precisam ser implementadas. O simulador da Sprint 4 segue independente.

## Verificação

Execute tests/tenant_orders.sql em um banco de desenvolvimento recém-migrado, como administrador. O teste pressupõe os preços iniciais, cria fixtures transitórias e usa rollback. Não reproduza as migrações já aplicadas no projeto remoto.
