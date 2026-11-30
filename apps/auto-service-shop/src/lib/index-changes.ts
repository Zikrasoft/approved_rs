import type {
  ISearchModuleService,
  MedusaContainer,
} from '@medusajs/framework/types';
import { Modules } from '@medusajs/framework/utils';

import { chunksOf } from '../modules/_shared/chunks';
import {
  PART_CHANGED_EVENT,
  PART_IDENTIFIER_INDEX,
  PART_IDENTIFIERS_DELETED_EVENT,
  SEARCH_REINDEX_BATCH_SIZE,
} from '../search/part-changed-event';

export type IndexChanges = {
  partIds?: Iterable<string>;
  deletedIdentifierIds?: string[];
};

export const hasNoActiveVersion = async (scope: MedusaContainer) =>
  (
    await scope.resolve<ISearchModuleService>(Modules.SEARCH).listIndexes()
  ).some(
    ({ name, status }) =>
      name === PART_IDENTIFIER_INDEX && status === 'pending',
  );

export async function emitIndexChanges(
  scope: MedusaContainer,
  { partIds = [], deletedIdentifierIds = [] }: IndexChanges,
): Promise<void> {
  const changed = [...new Set(partIds)];
  const messages = [
    ...(deletedIdentifierIds.length
      ? [
          {
            name: PART_IDENTIFIERS_DELETED_EVENT,
            data: { ids: deletedIdentifierIds },
          },
        ]
      : []),
    ...chunksOf(changed, SEARCH_REINDEX_BATCH_SIZE).map((part_ids) => ({
      name: PART_CHANGED_EVENT,
      data: { part_ids },
    })),
  ];
  if (messages.length && !(await hasNoActiveVersion(scope))) {
    await scope
      .resolve(Modules.EVENT_BUS)
      .emit<{ part_ids?: string[]; ids?: string[] }>(messages);
  }
}
