import { describe, expect, test } from 'vitest';
import { getOpenSourceMetricCards } from './openSourceMetrics';

describe('open source metric cards', () => {
  test('counts merged and open contributions from GitHub and GitLab', () => {
    const metricCards = getOpenSourceMetricCards([
      { platform: 'GitHub', repository: 'org/repo-one', status: 'Merged' },
      { platform: 'GitHub', repository: 'org/repo-one', status: 'Open' },
      { platform: 'GitLab', repository: 'org/repo-two', status: 'Merged' },
      { platform: 'GitLab', repository: 'org/repo-two', status: 'Open' },
      { platform: 'GitHub', repository: 'org/repo-three', status: 'Closed' },
    ]);

    expect(metricCards).toContainEqual({ label: 'Merged PRs / MRs', value: 2 });
    expect(metricCards).toContainEqual({ label: 'Open PRs / MRs', value: 2 });
    expect(metricCards.find((metric) => metric.label === 'Organizations')).toMatchObject({
      logos: [{ name: 'org', src: 'https://github.com/org.png?size=64' }],
    });
    expect(metricCards).not.toContainEqual({ label: 'Repositories', value: 3 });
    expect(metricCards).not.toContainEqual({ label: 'Closed', value: 1 });
  });
});
