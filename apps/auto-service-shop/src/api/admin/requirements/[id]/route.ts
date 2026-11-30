import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from '@medusajs/framework/http';

import { CATALOG_MODULE } from '../../../../modules/catalog';
import type CatalogModuleService from '../../../../modules/catalog/service';
import { emitIndexChanges } from '../../../../lib/index-changes';

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
): Promise<void> {
  const { id } = req.params;

  const catalog: CatalogModuleService = req.scope.resolve(CATALOG_MODULE);

  const { field } = await catalog.retrieveRequirement(id, {
    relations: ['field'],
  });
  await catalog.deleteRequirements(id);
  const parts = await catalog.listParts(
    { category_id: field.category_id },
    { select: ['id'], take: null },
  );
  await emitIndexChanges(req.scope, { partIds: parts.map(({ id }) => id) });

  res.json({ id, object: 'requirement', deleted: true });
}
