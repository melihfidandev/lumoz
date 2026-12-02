// POST /functions/v1/dev-tools  { action }
//
// SADECE GELİŞTİRME: test için kredi/abonelik durumunu değiştirir.
// LUMOZ_DEV_TOOLS=true sırrı olmayan projede (lumoz-prod) her istek 404 döner.
import { admin, dbErrorCode, devToolsEnabled, errorResponse, getUser, json } from '../_shared/server.ts';

const ACTIONS = ['add_credits', 'reset_credits', 'set_gold', 'set_gold_max', 'end_gold'] as const;
type Action = (typeof ACTIONS)[number];

const isAction = (value: unknown): value is Action => ACTIONS.some((a) => a === value);

async function readBalance(userId: string) {
  const { data, error } = await admin
    .from('credit_balances')
    .select('sub_credits, pack_credits, total')
    .eq('user_id', userId)
    .single();
  if (error || !data) throw new Error(dbErrorCode(error));
  return data;
}

async function run(userId: string, action: Action): Promise<void> {
  const metadata = { source: 'dev-tools', action };

  if (action === 'add_credits') {
    const { error } = await admin.rpc('apply_credits', {
      p_user_id: userId,
      p_reason: 'admin_adjust',
      p_pack_delta: 100,
      p_metadata: metadata,
    });
    if (error) throw new Error(dbErrorCode(error));
    return;
  }

  if (action === 'reset_credits') {
    const balance = await readBalance(userId);
    if (balance.total === 0) return;
    const { error } = await admin.rpc('apply_credits', {
      p_user_id: userId,
      p_reason: 'admin_adjust',
      p_sub_delta: -balance.sub_credits,
      p_pack_delta: -balance.pack_credits,
      p_metadata: metadata,
    });
    if (error) throw new Error(dbErrorCode(error));
    return;
  }

  // Abonelik kredisi (Gold 150 / Gold Max 350 / bitti 0). Abonelik durumunun kendisi
  // RevenueCat bağlanana kadar uygulamada taklit edilir.
  const amount = action === 'set_gold' ? 150 : action === 'set_gold_max' ? 350 : 0;
  const { error } = await admin.rpc('set_subscription_credits', {
    p_user_id: userId,
    p_amount: amount,
    p_idempotency_key: `dev:${action}:${crypto.randomUUID()}`,
    p_metadata: metadata,
  });
  if (error) throw new Error(dbErrorCode(error));
}

Deno.serve(async (req) => {
  if (!devToolsEnabled) return errorResponse(404, 'not_found');
  if (req.method !== 'POST') return errorResponse(405, 'method_not_allowed');

  const user = await getUser(req);
  if (!user) return errorResponse(401, 'not_authenticated');

  let action: unknown;
  try {
    ({ action } = await req.json());
  } catch {
    return errorResponse(400, 'invalid_body');
  }
  if (!isAction(action)) return errorResponse(400, 'invalid_action');

  try {
    await run(user.id, action);
    return json(200, { balance: await readBalance(user.id) });
  } catch (err) {
    return errorResponse(500, err instanceof Error ? err.message : 'unknown_error');
  }
});
