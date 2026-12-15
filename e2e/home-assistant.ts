import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('pick, edit, save and reopen the pet card in Home Assistant', async ({
  page,
  request,
  baseURL,
}) => {
  const clientId = `${baseURL}/`;
  const user = await request.post('/api/onboarding/users', {
    data: {
      name: 'Card test',
      username: 'tester',
      password: randomUUID(),
      language: 'en',
      client_id: clientId,
    },
  });
  await expect(user).toBeOK();
  const { auth_code } = await user.json();
  const token = await request.post('/auth/token', {
    form: {
      grant_type: 'authorization_code',
      code: auth_code,
      client_id: clientId,
    },
  });
  await expect(token).toBeOK();
  const auth = await token.json();
  // The onboarding endpoint is available while Core still installs integrations.
  await expect
    .poll(
      async () => {
        const response = await request.get('/api/core/state', {
          headers: { Authorization: `Bearer ${auth.access_token}` },
        });
        return (await response.json()).state;
      },
      { timeout: 120_000 },
    )
    .toBe('RUNNING');
  await page.addInitScript(
    ({ origin, tokens }) => {
      if (location.origin === origin)
        localStorage.setItem('hassTokens', tokens);
    },
    {
      origin: baseURL,
      tokens: JSON.stringify({
        ...auth,
        hassUrl: baseURL,
        clientId,
        expires: Date.now() + auth.expires_in * 1000,
      }),
    },
  );

  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await page.goto('/lovelace/0?edit=1');
  const httpSettings = page.getByRole('dialog', {
    name: 'Confirm new HTTP server configuration',
  });
  await page.addLocatorHandler(httpSettings, () => button('Confirm').click());
  await button('Add card').click();
  await button('Browse all cards').click();
  await page.getByRole('textbox').fill('Litter-Robot');
  await expect(button('Litter-Robot Card')).toBeVisible();
  await button('Litter-Robot Pet Card').click();
  const title = page.getByRole('textbox', { name: 'Card title' });
  await title.fill('Cat history');
  await button('Save').click();
  await expect(title).toHaveCount(0);
  await button('Done').click();
  await expect(button('Done')).toHaveCount(0);
  await page.goto('/lovelace/0?edit=1');
  await page.reload();
  await page.locator('litter-robot-pet-card').hover();
  await button('Edit').click();
  await expect(title).toHaveValue('Cat history');
});
