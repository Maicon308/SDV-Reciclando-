import { test, expect } from '@playwright/test';

test('home renders real images, navigation and has no horizontal overflow', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Reciclar');
  await expect(page.locator('.post-card')).toHaveCount(3);
  const images = await page
    .locator('.hero img')
    .evaluateAll((elements) =>
      elements.every((element) => (element as HTMLImageElement).naturalWidth > 0),
    );
  expect(images).toBeTruthy();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBeTruthy();
  await page.screenshot({
    path: `test-results/home-${testInfo.project.name}.png`,
    fullPage: testInfo.project.name === 'desktop',
  });
  await page.getByRole('link', { name: 'Conheça nossa história', exact: true }).click();
  await expect(page).toHaveURL('/historia');
  await expect(
    page.getByRole('heading', { name: 'Toda transformação começa com gente.' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('blog search, category filtering and empty state work', async ({ page }) => {
  await page.goto('/blog');
  await expect(page.locator('.post-card')).toHaveCount(7);
  await page.getByRole('button', { name: 'Conquistas', exact: true }).click();
  await expect(page.locator('.post-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Todas', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Buscar histórias' }).fill('cozinha');
  await expect(page.locator('.post-card')).toHaveCount(1);
  await page.getByRole('searchbox').fill('nenhum-resultado-123');
  await expect(page.getByRole('heading', { name: 'Nenhuma história por aqui.' })).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(page.locator('.post-card')).toHaveCount(7);
  await page
    .getByRole('link', { name: 'Da Vila dos Herdeiros para a final da Expo Favela', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Da Vila dos Herdeiros para a final da Expo Favela',
  );
  await expect(page.getByRole('link', { name: 'Acessar publicação original' })).toHaveAttribute(
    'href',
    /expofavela.com.br/,
  );
});

test('gallery modal supports navigation, close and focus restoration', async ({ page }) => {
  await page.goto('/galeria');
  const trigger = page.getByRole('button', { name: 'Ampliar: A força de quem faz acontecer' });
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Próxima foto' }).click();
  await expect(page.getByRole('dialog')).toHaveAttribute(
    'aria-label',
    'Da Vila dos Herdeiros para o Brasil',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('contact prepares correct WhatsApp message without submitting visitor data', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') posts.push(request.url());
  });
  await page.goto('/contato');
  await page.getByLabel('Como você se chama?').fill('Pessoa de teste');
  await page.getByLabel('Sobre o que vamos conversar?').selectOption('Parcerias e ações');
  await page
    .getByLabel('Mensagem', { exact: true })
    .fill('Quero conversar sobre uma ação de reciclagem.');
  await page.getByRole('button', { name: 'Preparar mensagem' }).click();
  const link = page.getByRole('link', { name: 'Abrir no WhatsApp' });
  await expect(link).toBeVisible();
  const url = new URL((await link.getAttribute('href'))!);
  expect(url.hostname).toBe('wa.me');
  expect(url.searchParams.get('text')).toContain('Pessoa de teste');
  expect(url.searchParams.get('text')).toContain('Parcerias e ações');
  expect(posts).toEqual([]);
});

test('restricted area opens the custom login and never exposes the editor', async ({ page }) => {
  await page.goto('/acesso');
  await expect(page).toHaveURL('/painel/entrar');
  await expect(page.getByRole('button', { name: 'Entrar no meu blog' })).toBeVisible();
  await expect(page.locator('input[type="password"]')).toBeVisible();
  const session = await (await page.request.get('/api/editor/session/')).json();
  expect(session.authenticated).toBeFalsy();
  expect(session.csrf_token).toBeTruthy();
});

test('all public routes respond and keep their layout inside the viewport', async ({ page }) => {
  for (const route of [
    '/projetos',
    '/projetos/reciclagem-popular',
    '/redes',
    '/apoie',
    '/fontes',
    '/privacidade',
  ]) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      route,
    ).toBeTruthy();
  }
  await page.goto('/pagina-inexistente');
  await expect(page.getByRole('heading', { name: 'Essa página não está por aqui.' })).toBeVisible();
});

test('archive fallback is labelled when API is unavailable', async ({ page }) => {
  await page.route('**/api/posts/', (route) => route.fulfill({ status: 503, body: '{}' }));
  await page.goto('/blog');
  await expect(page.getByRole('status')).toContainText('Exibindo o arquivo de notícias');
  await expect(page.locator('.post-card')).toHaveCount(7);
});

test('mobile menu and project route are usable', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Menu móvel');
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await page
    .getByRole('navigation', { name: 'Navegação no celular' })
    .getByRole('link', { name: 'O que fazemos' })
    .click();
  await expect(page).toHaveURL('/projetos');
  await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeVisible();
  await page.getByRole('link', { name: 'Conheça o projeto' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Reciclagem popular');
});
