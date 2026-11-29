const { MedusaAppLoader } = require('@medusajs/framework');
const testUtils = require('@medusajs/test-utils/dist/index.js');

const {
  createDatabase,
  suiteDatabaseName,
  templateName,
} = require('./template-database');

MedusaAppLoader.prototype.runModulesMigrations = async () => {};
MedusaAppLoader.prototype.getLinksExecutionPlanner = async () => ({
  createPlan: async () => [],
  executePlan: async () => {},
});

const medusaIntegrationTestRunner = (options) => {
  const dbName = suiteDatabaseName(options);
  return testUtils.medusaIntegrationTestRunner({
    ...options,
    dbName,
    hooks: {
      ...options.hooks,
      beforeServerStart: async (container) => {
        await createDatabase(dbName, templateName());
        await options.hooks?.beforeServerStart?.(container);
      },
    },
  });
};

module.exports = { ...testUtils, medusaIntegrationTestRunner };
