export const TEST_PROJECT_PREFIX = 'crm-test';

const testProject = new RegExp(`^${TEST_PROJECT_PREFIX}-(\\d+)-[0-9a-f]{6}$`);

export function orphanedProjects(
  projects: string[],
  isAlive: (pid: number) => boolean,
): string[] {
  return [...new Set(projects)].filter((project) => {
    const owner = testProject.exec(project)?.[1];
    return owner !== undefined && !isAlive(Number(owner));
  });
}
