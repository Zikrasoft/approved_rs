import type { MedusaContainer } from '@medusajs/framework/types';
import { Modules } from '@medusajs/framework/utils';

import { emitIndexChanges } from '../index-changes';

const scopeWith = (status: string) => {
  const emit = jest.fn();
  const scope = {
    resolve: (name: string) =>
      name === Modules.EVENT_BUS
        ? { emit }
        : {
            listIndexes: async () => [{ name: 'part_identifier', status }],
          },
  } as unknown as MedusaContainer;
  return { scope, emit };
};

describe('emitIndexChanges', () => {
  it('emits nothing while the search index has no active version yet', async () => {
    const { scope, emit } = scopeWith('pending');

    await emitIndexChanges(scope, { partIds: ['part_1'] });

    expect(emit).not.toHaveBeenCalled();
  });

  it('emits the changed Parts in one event, each once, once the index is live', async () => {
    const { scope, emit } = scopeWith('ready');

    await emitIndexChanges(scope, { partIds: ['part_1', 'part_1'] });

    expect(emit).toHaveBeenCalledWith([
      { name: 'parts.part.changed', data: { part_ids: ['part_1'] } },
    ]);
  });

  it('splits many changed Parts into events of one reindex batch each', async () => {
    const { scope, emit } = scopeWith('ready');
    const partIds = Array.from({ length: 600 }, (_, index) => `part_${index}`);

    await emitIndexChanges(scope, { partIds });

    const [[messages]] = emit.mock.calls;
    expect(
      messages.map(
        ({ data }: { data: { part_ids: string[] } }) => data.part_ids.length,
      ),
    ).toEqual([250, 250, 100]);
    expect(
      messages.flatMap(
        ({ data }: { data: { part_ids: string[] } }) => data.part_ids,
      ),
    ).toEqual(partIds);
  });
});
