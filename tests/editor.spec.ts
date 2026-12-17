import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';

test('write a formatted story, save draft, schedule, publish, edit and archive through the visual blog', async ({
  page,
}, testInfo) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const title = `Verificação do blog ${testInfo.project.name} ${Date.now()}`;
  await page.goto('/painel');
  await page.getByLabel('Usuário', { exact: true }).fill(process.env.SDV_E2E_USERNAME!);
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SDV_E2E_PASSWORD!);
  await page.getByRole('button', { name: 'Entrar no meu blog' }).click();
  await expect(page.getByRole('heading', { name: 'Nossas histórias.' })).toBeVisible();
  await expect(page.locator('.cms-post-row').first()).toBeVisible();
  await page.screenshot({
    path: `test-results/painel-${testInfo.project.name}.png`,
    fullPage: testInfo.project.name === 'desktop',
  });
  await page.getByRole('link', { name: 'Nova publicação' }).click();
  await page.getByLabel('Título da publicação').fill(title);
  const text = page.getByRole('textbox', { name: 'Texto da publicação', exact: true });
  await text.click();
  await page.getByRole('button', { name: 'Negrito', exact: true }).click();
  await page.keyboard.type('Um encontro que transforma.');
  await page.getByRole('button', { name: 'Negrito', exact: true }).click();
  await page.keyboard.press('Enter');
  await page.keyboard.type('A comunidade celebra uma nova conquista.');
  await page
    .getByLabel('Resumo', { exact: true })
    .fill('Um registro temporário para verificar o novo editor.');
  await page
    .getByLabel('Enviar foto de capa')
    .setInputFiles(resolve('public/images/mulheres-sdv.jpg'));
  await page
    .getByLabel('Descrição da foto', { exact: true })
    .fill('Mulheres da equipe SDV reunidas.');
  await page.getByLabel('Crédito da fotografia', { exact: true }).fill('Divulgação / SDV');
  await page.getByLabel('Tenho autorização para publicar esta fotografia.').check();
  await page.getByRole('button', { name: 'Inserir foto no texto' }).click();
  const dialog = page.getByRole('dialog');
  await dialog
    .getByLabel('Fotografia', { exact: true })
    .setInputFiles(resolve('public/images/mulheres-sdv.jpg'));
  await dialog.getByLabel('Descrição da foto', { exact: true }).fill('Equipe SDV na atividade.');
  await dialog.getByLabel('Crédito da fotografia', { exact: true }).fill('Acervo SDV');
  await dialog.getByLabel('Tenho autorização para publicar esta fotografia.').check();
  await dialog.getByRole('button', { name: 'Inserir fotografia' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(text.locator('img')).toHaveCount(1);
  await page.getByRole('button', { name: 'Prévia', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByRole('dialog').locator('strong')).toContainText(
    'Um encontro que transforma.',
  );
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar', exact: true }).click();
  await page.getByRole('button', { name: 'Salvar rascunho', exact: true }).click();
  await expect(page).toHaveURL(/\/painel\/escrever\/\d+/);
  await expect(page.getByRole('status')).toContainText('Rascunho salvo');
  const id = page.url().split('/').pop();
  const draft = await (await page.request.get(`/api/editor/posts/${id}/`)).json();
  expect((await page.request.get(`/api/posts/${draft.slug}/`)).status()).toBe(404);
  await page.reload();
  await expect(text.locator('strong')).toContainText('Um encontro que transforma.');
  await expect(text.locator('img')).toHaveCount(1);
  await page.screenshot({
    path: `test-results/editor-${testInfo.project.name}.png`,
    fullPage: testInfo.project.name === 'desktop',
  });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBeTruthy();
  await page.getByLabel('Agendar para outro dia').check();
  await page.getByLabel('Data e horário', { exact: true }).fill('2035-05-25T10:00');
  await page.getByRole('button', { name: 'Agendar', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('agendada');
  expect((await page.request.get(`/api/posts/${draft.slug}/`)).status()).toBe(404);
  await page.getByLabel('Agendar para outro dia').uncheck();
  await page.getByRole('button', { name: 'Publicar', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Sua história está no ar!');
  const published = await (await page.request.get(`/api/posts/${draft.slug}/`)).json();
  expect(published.title).toBe(title);
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Ver no site', exact: true }).click();
  const popup = await popupPromise;
  await expect(popup.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(popup.locator('.rich-content strong')).toContainText('Um encontro que transforma.');
  await expect(popup.locator('.rich-content img')).toHaveAttribute(
    'alt',
    'Equipe SDV na atividade.',
  );
  await popup.close();
  await page.getByLabel('Título da publicação').fill(`${title} atualizada`);
  await page.getByRole('button', { name: 'Atualizar no site' }).click();
  await expect(page.getByRole('status')).toContainText('Sua história está no ar!');
  expect((await (await page.request.get(`/api/posts/${draft.slug}/`)).json()).title).toBe(
    `${title} atualizada`,
  );
  await page.getByRole('button', { name: 'Arquivar publicação' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Arquivar', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Publicação arquivada');
  expect((await page.request.get(`/api/posts/${draft.slug}/`)).status()).toBe(404);
  await page.getByRole('link', { name: 'Publicações', exact: true }).click();
  await page.getByRole('button', { name: /Arquivadas/ }).click();
  await page.getByLabel('Buscar publicações').fill(title);
  await expect(page.locator('.cms-post-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('button', { name: 'Entrar no meu blog' })).toBeVisible();
  expect((await page.request.get('/api/editor/posts/')).status()).toBe(401);
  expect(errors).toEqual([]);
});
