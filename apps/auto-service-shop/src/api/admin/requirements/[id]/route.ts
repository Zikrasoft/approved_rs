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

  await catalog.retrieveRequirement(id);
  const partIds = await catalog.requirementPartIds({ ids: [id] });
  await catalog.deleteRequirements(id);
  await emitIndexChanges(req.scope, { partIds });

  res.json({ id, object: 'requirement', deleted: true });
}
