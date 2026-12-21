import type { NextApiRequest, NextApiResponse } from 'next';
import type { BuildsError, SimulateError } from '../../../../lib/aoe4-build-order/api';
import { sendReply } from '../../../../lib/aoe4-build-order/api-route';
import { buildStoreFromEnv } from '../../../../lib/aoe4-build-order/build-store';
import { catalogForRequest } from '../../../../lib/aoe4-build-order/civ-catalog';
import type { CreateNamedBuildResponse } from '../../../../lib/aoe4-build-order/named-builds';
import { createNamedBuildReply } from '../../../../lib/aoe4-build-order/named-builds-routes';
import { clientKey } from '../../../../lib/aoe4-build-order/save-rate-limit';

export const config = { api: { bodyParser: { sizeLimit: '512kb' } } };

export default async function handler(req: NextApiRequest, res: NextApiResponse<CreateNamedBuildResponse | BuildsError | SimulateError>) {
  sendReply(res, await createNamedBuildReply(
    { method: req.method, body: req.body, clientKey: await clientKey(req) },
    { store: buildStoreFromEnv, catalog: catalogForRequest(req.body), nowMs: Date.now() },
  ));
}
