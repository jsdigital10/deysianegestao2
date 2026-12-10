/**
 * Suite de Verificação de Regras de Segurança Firestore — Deysiane Gestão
 * Documenta os 12 cenários adversariais ("Dirty Dozen") para auditoria das regras.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actorUid: string | null;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED' | 'ALLOW';
}

export const dirtyDozenPayloads: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Acesso cruzado a corridas de outro motorista',
    operation: 'get',
    path: '/users/driver_b/rides/ride_001',
    actorUid: 'driver_a',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Identity spoofing no campo uid ao criar corrida',
    operation: 'create',
    path: '/users/driver_a/rides/ride_002',
    actorUid: 'driver_a',
    payload: {
      uid: 'driver_b',
      amountCents: 4500,
      date: '2026-12-10',
      time: '14:30',
      occurredAtMs: 1796913000000,
      paymentMethod: 'Pix',
      platform: 'Uber',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Shadow field (isAdmin) na criação de perfil',
    operation: 'create',
    path: '/users/driver_a',
    actorUid: 'driver_a',
    payload: {
      uid: 'driver_a',
      fullName: 'Deysiane Silva',
      email: 'deysiane@exemplo.com',
      roleLabel: 'Motorista Particular',
      isAdmin: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Alteração de campo imutável uid no update da despesa',
    operation: 'update',
    path: '/users/driver_a/expenses/exp_001',
    actorUid: 'driver_a',
    payload: {
      uid: 'driver_b',
      amountCents: 12000,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Valor monetário negativo ou decimal em centavos',
    operation: 'create',
    path: '/users/driver_a/rides/ride_003',
    actorUid: 'driver_a',
    payload: {
      uid: 'driver_a',
      amountCents: -1500,
      date: '2026-12-10',
      time: '15:00',
      occurredAtMs: 1796914800000,
      paymentMethod: 'Dinheiro',
      platform: 'Particular',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Plataforma fora do enum permitido',
    operation: 'create',
    path: '/users/driver_a/rides/ride_004',
    actorUid: 'driver_a',
    payload: {
      uid: 'driver_a',
      amountCents: 2500,
      date: '2026-12-10',
      time: '15:15',
      occurredAtMs: 1796915700000,
      paymentMethod: 'Pix',
      platform: 'PlataformaDesconhecida',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Resource poisoning com observação > 400 caracteres',
    operation: 'create',
    path: '/users/driver_a/rides/ride_005',
    actorUid: 'driver_a',
    payload: {
      uid: 'driver_a',
      amountCents: 3000,
      date: '2026-12-10',
      time: '16:00',
      occurredAtMs: 1796918400000,
      paymentMethod: 'Cartão',
      platform: '99',
      notes: 'X'.repeat(401),
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Path variable inválido com mais de 128 chars',
    operation: 'create',
    path: `/users/driver_a/rides/${'a'.repeat(130)}`,
    actorUid: 'driver_a',
    payload: {
      uid: 'driver_a',
      amountCents: 2000,
      date: '2026-12-10',
      time: '16:10',
      occurredAtMs: 1796919000000,
      paymentMethod: 'Pix',
      platform: 'Uber',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Tentativa de falsificar createdAt diferente de request.time',
    operation: 'create',
    path: '/users/driver_a/goals/daily',
    actorUid: 'driver_a',
    payload: {
      uid: 'driver_a',
      goalType: 'daily',
      title: 'Meta Diária',
      targetCents: 30000,
      active: true,
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Reabertura de jornada finalizada (terminal state lock)',
    operation: 'update',
    path: '/users/driver_a/workSessions/session_001',
    actorUid: 'driver_a',
    payload: {
      status: 'active',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Listagem global da coleção users',
    operation: 'list',
    path: '/users',
    actorUid: 'driver_a',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Escrita em documento arbitrário dentro de settings',
    operation: 'create',
    path: '/users/driver_a/settings/hack',
    actorUid: 'driver_a',
    payload: {
      uid: 'driver_a',
      soundEnabled: true,
      defaultPlatform: 'Uber',
      defaultPaymentMethod: 'Pix',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
