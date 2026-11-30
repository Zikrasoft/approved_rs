import type { MedusaContainer } from '@medusajs/framework/types';

import { hasNoActiveVersion } from '../src/lib/index-changes';

export const untilPartsIndexLive = async (container: MedusaContainer) => {
  while (await hasNoActiveVersion(container)) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
};
