import { Migration } from '@medusajs/framework/mikro-orm/migrations';

export class Migration20261130053623 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_fitment_updated_at" ON "fitment" ("updated_at") WHERE deleted_at IS NULL;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_fitment_updated_at";`);
  }
}
