// The build-search worker entry: runs each `start` request through the handler.
import { loadGameData } from '../../../lib/aoe4-build-order/data';
import type { SearchWorkerMessage, SearchWorkerRequest } from '../../../lib/aoe4-build-order/search/worker-protocol';
import { handleSearchStart } from './search-worker-handler';

const post = (message: SearchWorkerMessage) => self.postMessage(message);

self.onmessage = (event: MessageEvent<SearchWorkerRequest>) => {
  const request = event.data;
  if (request.type !== 'start') return;
  try {
    handleSearchStart(request, { post, data: loadGameData('english'), now: Date.now });
  } catch (error) {
    post({ type: 'error', runId: request.runId, message: error instanceof Error ? error.message : String(error) });
  }
};
