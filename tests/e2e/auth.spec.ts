import { expect, test } from "@playwright/test";

const hasRealAuth = Boolean(
  process.env.E2E_MAGIC_LINK_URL_A && process.env.E2E_MAGIC_LINK_URL_B,
);

test.describe("autenticação", () => {
  test.skip(
    !hasRealAuth,
    "Requer E2E_MAGIC_LINK_URL_A/B de contas reais do Supabase Auth.",
  );

  test("visitante anônimo é redirecionado para login", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: /entrar na muvuca/i })).toBeVisible();
  });

  test("magic link A entra e logout encerra sessão", async ({ page }) => {
    await page.goto(process.env.E2E_MAGIC_LINK_URL_A!);
    await expect(page.getByText("Biblioteca", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /sair/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("magic link B entra em sessão isolada", async ({ page }) => {
    await page.goto(process.env.E2E_MAGIC_LINK_URL_B!);
    await expect(page.getByText("Biblioteca", { exact: true }).first()).toBeVisible();
  });
});
