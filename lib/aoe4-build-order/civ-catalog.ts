import { loadGameData } from './data';
import { DEFAULT_CIV, isCivId, type CivId } from './model';
import { buildOrderCatalog, isRecord, type BuildOrderCatalog } from './schema';

const catalogs = new Map<CivId, BuildOrderCatalog>();

/** The civ's BuildOrderCatalog, built once from its game data and reused (Build order input). */
export function civCatalog(civ: CivId): BuildOrderCatalog {
  let catalog = catalogs.get(civ);
  if (catalog === undefined) {
    catalog = buildOrderCatalog(loadGameData(civ));
    catalogs.set(civ, catalog);
  }
  return catalog;
}

/**
 * The catalog for a request body: the catalog of `body.buildOrder.civ` when that is a known civ, else the default
 * civ's, so an unknown civ still reaches validation and gets its `unknown civ` issue there.
 */
export function catalogForRequest(body: unknown): BuildOrderCatalog {
  const order: unknown = isRecord(body) ? body.buildOrder : undefined;
  const civ: unknown = isRecord(order) ? order.civ : undefined;
  return civCatalog(isCivId(civ) ? civ : DEFAULT_CIV);
}
