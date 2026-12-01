import { expect, test } from '@playwright/test';
import { apiLogin } from './helpers/api';
import { uiLogin } from './helpers/ui';

interface Summary {
  total_storage: number;
  occupied: number;
  free: number;
}

interface History {
  days: Array<{ date: string; occupied: number; free: number }>;
}

test('auditor dashboard shows live counts and 7 days of history matching the API', async ({ page }) => {
  const auditor = await apiLogin('auditor');
  try {
    await uiLogin(page, 'auditor');
    await page.getByTestId('nav-dashboard').click();

    const occupiedStat = page.getByTestId('stat-occupied');
    const freeStat = page.getByTestId('stat-free');

    // Re-read the API on each attempt so the comparison holds even if stock changes meanwhile.
    await expect(async () => {
      const summary = (await (await auditor.ctx.get('/api/dashboard/summary/')).json()) as Summary;
      const occupied = Number(await occupiedStat.innerText());
      const free = Number(await freeStat.innerText());
      expect(occupied + free).toBe(24);
      expect(summary.total_storage).toBe(24);
      expect(occupied).toBe(summary.occupied);
      expect(free).toBe(summary.free);
    }).toPass({ timeout: 10_000 });

    await expect(page.getByTestId('history-chart')).toBeVisible();
    const rows = page.getByTestId('history-table').locator('tbody tr');
    await expect(rows).toHaveCount(7);
    await expect(page.getByTestId('history-definition')).toContainText(/in stock at the end of/i);

    // Every day sums to 24, and today's value (last row) equals the live occupied count.
    const historyResponse = await auditor.ctx.get('/api/dashboard/history/', { params: { days: 7 } });
    expect(historyResponse.status()).toBe(200);
    const history = (await historyResponse.json()) as History;
    expect(history.days).toHaveLength(7);
    for (const day of history.days) expect(day.occupied + day.free).toBe(24);
    const summary = (await (await auditor.ctx.get('/api/dashboard/summary/')).json()) as Summary;
    expect(history.days[6].occupied).toBe(summary.occupied);
    await expect(rows.last().locator('td').nth(1)).toHaveText(String(history.days[6].occupied));
  } finally {
    await auditor.dispose();
  }
});
