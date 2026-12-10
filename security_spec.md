# Especificação de Segurança Firestore — Deysiane Gestão

## 1. Invariantes de Dados

1. **Isolamento Absoluto por Motorista (`users/{uid}`)**: Nenhum usuário autenticado pode ler, listar, criar, alterar ou excluir qualquer documento fora da sua própria árvore `/users/{request.auth.uid}/...`.
2. **Integridade de Propriedade (`uid` imutável)**: Todo documento de perfil, corrida, despesa, meta, jornada e preferência deve conter `uid == request.auth.uid` na criação e mantê-lo inalterado nas atualizações (`incoming().uid == existing().uid`).
3. **Valores Monetários em Centavos Inteiros**: Campos financeiros (`amountCents`, `targetCents`, `revenueCents`, `expensesCents`) devem ser inteiros (`is int`) dentro de limites válidos (`> 0` para lançamentos e metas, `>= 0` para acumulados de jornada).
4. **Integridade Temporal (`request.time`)**: `createdAt` na criação e `updatedAt` na criação e atualização devem corresponder estritamente ao `request.time` do servidor. `createdAt` é imutável após a criação.
5. **Bloqueio de Estado Terminal em Jornadas (`workSessions`)**: Uma jornada com `status == 'completed'` é terminal e não pode ter seu status revertido nem seus horários ou totais adulterados posteriormente (apenas exclusão pelo próprio dono se necessário, ou imutabilidade de campos terminais).
6. **Bloqueio de Campos Fantasmas ("Shadow Writes")**: Todas as coleções validam `keys().hasAll(...) && keys().hasOnly(...)` na criação e `affectedKeys().hasOnly(...)` nas atualizações.
7. **Proteção de Path Variables**: Todos os IDs (`uid`, `rideId`, `expenseId`, `goalId`, `sessionId`, `settingId`) são validados contra `^[a-zA-Z0-9_\\-]+$` e tamanho máximo de 128 caracteres.

## 2. Payloads "Dirty Dozen" (Testes Adversariais)

1. **Acesso Cruzado (Cross-Tenant Read/Write)**: Usuário A tenta ler ou escrever em `/users/userB/rides/ride1`. -> `PERMISSION_DENIED`.
2. **Falsificação de Identidade no Payload (`uid` Spoofing)**: Usuário A grava em `/users/userA/rides/ride1` com `{ uid: "userB", ... }`. -> `PERMISSION_DENIED`.
3. **Campo Fantasma ("Shadow Field") na Criação**: Enviar `isAdmin: true` ou `bonus: 99999` junto a uma corrida válida. -> `PERMISSION_DENIED`.
4. **Campo Fantasma na Atualização**: Atualizar `amountCents` de uma corrida enviando junto `uid: "other"` ou `extraFlag: true`. -> `PERMISSION_DENIED`.
5. **Valor Monetário Negativo ou Float**: Enviar `amountCents: -500` ou `amountCents: 45.5` em corrida ou despesa. -> `PERMISSION_DENIED`.
6. **Plataforma ou Pagamento Inválido**: Enviar `platform: "HackUber"` ou `paymentMethod: "Bitcoin"`. -> `PERMISSION_DENIED`.
7. **Injeção de String Gigante (Denial of Wallet)**: Enviar `notes` com 5.000 caracteres (> 400) ou `description` com 1.000 caracteres (> 240). -> `PERMISSION_DENIED`.
8. **ID Envenenado (Path Poisoning)**: Tentar criar documento com ID contendo caracteres inválidos ou > 128 caracteres. -> `PERMISSION_DENIED`.
9. **Adulteração de Timestamp (`createdAt`)**: Enviar timestamp falso de cliente em `createdAt` na criação ou alterar `createdAt` no `update`. -> `PERMISSION_DENIED`.
10. **Reabertura de Jornada Terminal (`workSessions`)**: Tentar atualizar `status` de `'completed'` de volta para `'active'`. -> `PERMISSION_DENIED`.
11. **Listagem Global Sem Escopo**: Tentar listar `/users` raiz ou `/users/{otherUid}/rides`. -> `PERMISSION_DENIED`.
12. **Preferências Fora do Documento `preferences`**: Tentar criar `/users/{uid}/settings/arbitraryDoc`. -> `PERMISSION_DENIED`.
