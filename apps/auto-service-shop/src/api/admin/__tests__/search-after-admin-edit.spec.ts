import { Modules } from '@medusajs/framework/utils';
import { medusaIntegrationTestRunner } from '@medusajs/test-utils';

import { createAdminAuth } from '../../../../integration-tests/adminAuth';
import { untilPartsIndexLive } from '../../../../integration-tests/partsIndex';
import { createVehicleFixture } from '../../../../integration-tests/vehicleFixture';
import { CATALOG_MODULE } from '../../../modules/catalog';
import type CatalogModuleService from '../../../modules/catalog/service';

type Message = { name: string; data: { part_ids?: string[]; ids?: string[] } };

medusaIntegrationTestRunner({
  moduleName: 'catalog',
  dbName: 'medusa-search-after-admin-edit-integration',
  testSuite: ({ api, getContainer }) => {
    describe('search after an admin edit', () => {
      let adminHeaders: { headers: { authorization: string } };
      let catalog: CatalogModuleService;
      let brandId: string;
      let sequence = 0;

      const emitted = () => {
        const emit = jest.spyOn(
          getContainer().resolve(Modules.EVENT_BUS),
          'emit',
        );
        return () =>
          emit.mock.calls.flatMap(
            ([messages]) => [messages].flat() as Message[],
          );
      };

      const changedParts = (messages: Message[]) =>
        messages.flatMap(({ name, data }) =>
          name === 'parts.part.changed' ? (data.part_ids ?? []) : [],
        );

      const deletedNumbers = (messages: Message[]) =>
        messages.flatMap(({ name, data }) =>
          name === 'parts.part_identifier.deleted' ? (data.ids ?? []) : [],
        );

      const categorisedPart = async () => {
        sequence += 1;
        const category = await catalog.createCategories({
          slug: `batteries-${sequence}`,
          name: `Аккумуляторы ${sequence}`,
        });
        const field = await catalog.createCategoryFields({
          category_id: category.id,
          key: 'capacity',
          type: 'number',
          label: 'Емкость',
          facet: true,
        });
        const partId = await catalog.createPartWithIdentifiers({
          name: 'Аккумулятор',
          category_id: category.id,
          attributes: { capacity: 70 },
          identifiers: [
            { type: 'oem', brand_id: brandId, value: `BAT ${sequence} A` },
            { type: 'oem', brand_id: brandId, value: `BAT ${sequence} B` },
          ],
        });
        const car = await createVehicleFixture(catalog, {
          typeCode: `T${sequence}`,
          modelSlug: `model-${sequence}`,
          chassisCode: `C${sequence}`,
          engineCode: `E${sequence}`,
        });
        await catalog.createFitments({
          part_id: partId,
          vehicle_id: car.vehicle.id,
        });
        const numbers = await catalog.listPartIdentifiers({ part_id: partId });
        return { category, field, partId, car, numbers };
      };

      beforeAll(async () => {
        await untilPartsIndexLive(getContainer());
        catalog = getContainer().resolve(CATALOG_MODULE);
        brandId = (await catalog.createBrands({ name: 'Varta', slug: 'varta' }))
          .id;
        adminHeaders = await createAdminAuth(
          getContainer(),
          api,
          'admin@search-after-admin-edit.local',
          'supersecret',
        );
      });

      afterEach(() => jest.restoreAllMocks());

      it('drops a deleted number and reindexes the Part that keeps the others', async () => {
        const { partId, numbers } = await categorisedPart();
        const messages = emitted();

        await api.delete(
          `/admin/part-identifiers/${numbers[0].id}`,
          adminHeaders,
        );

        expect(deletedNumbers(messages())).toEqual([numbers[0].id]);
        expect(changedParts(messages())).toEqual([partId]);
      });

      it('drops every number of a deleted Part', async () => {
        const { partId, numbers } = await categorisedPart();
        const messages = emitted();

        await api.delete(`/admin/parts/${partId}`, adminHeaders);

        expect(deletedNumbers(messages()).sort()).toEqual(
          numbers.map(({ id }) => id).sort(),
        );
      });

      it('reindexes the Parts that fitted a deleted Vehicle', async () => {
        const { partId, car } = await categorisedPart();
        const messages = emitted();

        await api.delete(`/admin/vehicles/${car.vehicle.id}`, adminHeaders);

        expect(changedParts(messages())).toEqual([partId]);
      });

      it('reindexes the Parts of the Category a deleted Requirement was on', async () => {
        const { partId, field, car } = await categorisedPart();
        const requirement = await catalog.createRequirement({
          field_id: field.id,
          chassis_id: car.chassis.id,
          option_keys: null,
          min: 60,
          max: null,
          quantity: 1,
        });
        const messages = emitted();

        await api.delete(`/admin/requirements/${requirement.id}`, adminHeaders);

        expect(changedParts(messages())).toEqual([partId]);
      });

      it('reindexes the Part of a deleted Fitment', async () => {
        const { partId } = await categorisedPart();
        const [fitment] = await catalog.listFitments({ part_id: partId });
        const messages = emitted();

        await api.delete(`/admin/fitments/${fitment.id}`, adminHeaders);

        expect(changedParts(messages())).toEqual([partId]);
      });

      it('reindexes the Part detached from cars in bulk', async () => {
        const { partId, car } = await categorisedPart();
        const messages = emitted();

        await api.post(
          '/admin/fitments/bulk/delete',
          { part_id: partId, chassis_id: car.chassis.id },
          adminHeaders,
        );

        expect(changedParts(messages())).toEqual([partId]);
      });

      it('reindexes the Parts of a Requirement on an edited engine', async () => {
        const { partId, field, car } = await categorisedPart();
        await catalog.createRequirement({
          field_id: field.id,
          engine_id: car.engine.id,
          option_keys: null,
          min: 60,
          max: null,
          quantity: 1,
        });
        await categorisedPart();
        const messages = emitted();

        await api.post(
          `/admin/engines/${car.engine.id}`,
          { family: 'B48' },
          adminHeaders,
        );

        expect(changedParts(messages())).toEqual([partId]);
      });

      it('reindexes the Parts of a Requirement on the engine a car moves to', async () => {
        const { partId, field } = await categorisedPart();
        const target = await createVehicleFixture(catalog, {
          typeCode: 'MOVE',
          modelSlug: 'move-model',
          chassisCode: 'MV',
          engineCode: 'MOVE1',
        });
        await catalog.createRequirement({
          field_id: field.id,
          engine_id: target.engine.id,
          option_keys: null,
          min: 60,
          max: null,
          quantity: 1,
        });
        const { car } = await categorisedPart();
        const messages = emitted();

        await api.post(
          `/admin/vehicles/${car.vehicle.id}`,
          { engine_id: target.engine.id },
          adminHeaders,
        );

        expect(changedParts(messages())).toContain(partId);
      });

      it('reindexes nothing when a car is edited without moving engine or model', async () => {
        const { car } = await categorisedPart();
        const messages = emitted();

        await api.post(
          `/admin/vehicles/${car.vehicle.id}`,
          { power_kw: 150 },
          adminHeaders,
        );

        expect(changedParts(messages())).toEqual([]);
      });
    });
  },
});
