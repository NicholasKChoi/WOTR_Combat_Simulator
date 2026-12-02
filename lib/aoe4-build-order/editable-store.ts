// The BuildStore methods of the editable kinds (named builds, build sets), which every store builds from one keyed
// set of create, fresh read, compare-and-swap and delete per kind.
import type { BuildStore, PutResult, ReplaceResult, StoredWithEtag } from './build-store';

/** The create, fresh read, compare-and-swap and delete of one editable kind, under that kind's keys. */
export interface EditableMethods {
  create(id: string, json: string): Promise<PutResult>;
  get(id: string): Promise<StoredWithEtag | null>;
  replace(id: string, json: string, etag: string): Promise<ReplaceResult>;
  remove(id: string): Promise<void>;
}

type EditableStoreMethods = Pick<BuildStore, 'createNamed' | 'getNamed' | 'replaceNamed' | 'deleteNamed' | 'createSet' | 'getSet' | 'replaceSet' | 'deleteSet'>;

/** The named-build and build-set methods of a BuildStore over each kind's own keyed methods. */
export function editableStoreMethods(named: EditableMethods, sets: EditableMethods): EditableStoreMethods {
  return {
    createNamed: named.create,
    getNamed: named.get,
    replaceNamed: named.replace,
    deleteNamed: named.remove,
    createSet: sets.create,
    getSet: sets.get,
    replaceSet: sets.replace,
    deleteSet: sets.remove,
  };
}
