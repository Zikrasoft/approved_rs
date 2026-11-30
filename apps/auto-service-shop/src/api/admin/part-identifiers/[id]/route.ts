import type {
  AuthenticatedMedusaRequest,
  MedusaRequest,
  MedusaResponse,
} from '@medusajs/framework/http';

import { CATALOG_MODULE } from '../../../../modules/catalog';
import type CatalogModuleService from '../../../../modules/catalog/service';
import type { AdminUpdatePartIdentifierType } from '../../validators';
import { updatedBy } from '../../../../lib/editors';
import { deletePartIdentifierWorkflow } from '../../../../workflows/delete-catalog-rows';
import { emitIndexChanges } from '../../../../lib/index-changes';

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpdatePartIdentifierType>,
  res: MedusaResponse,
): Promise<void> {
  const { id } = req.params;
  const catalog: CatalogModuleService = req.scope.resolve(CATALOG_MODULE);

  await catalog.retrievePartIdentifier(id);
  const { superseded, updated_by } = await catalog.updatePartIdentifiers({
    id,
    superseded: req.validatedBody.superseded,
    ...updatedBy(req),
  });

  res.json({ part_identifier: { id, superseded, updated_by } });
}

export async function DELETE(
  req: MedusaRequest,
  res: MedusaResponse,
): Promise<void> {
  const { id } = req.params;
  const catalog: CatalogModuleService = req.scope.resolve(CATALOG_MODULE);

  const { part_id } = await catalog.retrievePartIdentifier(id, {
    select: ['part_id'],
  });
  await deletePartIdentifierWorkflow(req.scope).run({ input: { id } });
  await emitIndexChanges(req.scope, {
    partIds: [part_id],
    deletedIdentifierIds: [id],
  });

  res.json({ id, object: 'part_identifier', deleted: true });
}
