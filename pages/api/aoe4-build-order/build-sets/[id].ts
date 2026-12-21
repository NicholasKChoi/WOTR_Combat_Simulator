import type { NextApiRequest, NextApiResponse } from 'next';
import type { BuildsError, SimulateError } from '../../../../lib/aoe4-build-order/api';
import { sendReply } from '../../../../lib/aoe4-build-order/api-route';
import { buildStoreFromEnv } from '../../../../lib/aoe4-build-order/build-store';
import type { BuildSet, UpdateBuildSetResponse } from '../../../../lib/aoe4-build-order/build-sets';
import { buildSetReply } from '../../../../lib/aoe4-build-order/build-sets-routes';
import { civCatalog } from '../../../../lib/aoe4-build-order/civ-catalog';
import { DEFAULT_CIV } from '../../../../lib/aoe4-build-order/model';
import { deploymentEnv } from '../../../../lib/aoe4-build-order/saved-builds';
import { clientKey } from '../../../../lib/aoe4-build-order/save-rate-limit';

export const config = { api: { bodyParser: { sizeLimit: '16kb' } } };

export default async function handler(req: NextApiRequest, res: NextApiResponse<BuildSet | UpdateBuildSetResponse | BuildsError | SimulateError>) {
  sendReply(res, await buildSetReply(
    {
      method: req.method,
      id: req.query.id,
      body: req.body,
      authorization: req.headers.authorization,
      ifMatch: req.headers['if-match'],
      clientKey: await clientKey(req),
    },
    {
      store: buildStoreFromEnv,
      dataPatch: civCatalog(DEFAULT_CIV).dataPatch,
      env: deploymentEnv({ VERCEL: process.env.VERCEL, VERCEL_ENV: process.env.VERCEL_ENV }),
      nowMs: Date.now(),
    },
  ));
}
