import type { NextApiRequest, NextApiResponse } from 'next';
import type { BuildsError, SimulateError } from '../../../../lib/aoe4-build-order/api';
import { sendReply } from '../../../../lib/aoe4-build-order/api-route';
import { buildStoreFromEnv } from '../../../../lib/aoe4-build-order/build-store';
import type { CreateBuildSetResponse } from '../../../../lib/aoe4-build-order/build-sets';
import { createBuildSetReply } from '../../../../lib/aoe4-build-order/build-sets-routes';
import { civCatalog } from '../../../../lib/aoe4-build-order/civ-catalog';
import { DEFAULT_CIV } from '../../../../lib/aoe4-build-order/model';
import { clientKey } from '../../../../lib/aoe4-build-order/save-rate-limit';

export const config = { api: { bodyParser: { sizeLimit: '16kb' } } };

export default async function handler(req: NextApiRequest, res: NextApiResponse<CreateBuildSetResponse | BuildsError | SimulateError>) {
  sendReply(res, await createBuildSetReply(
    { method: req.method, body: req.body, clientKey: await clientKey(req) },
    { store: buildStoreFromEnv, dataPatch: civCatalog(DEFAULT_CIV).dataPatch, nowMs: Date.now() },
  ));
}
