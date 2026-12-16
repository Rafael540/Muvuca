import { expect, test, type Page } from "@playwright/test";

const hasRealAuth = Boolean(
  process.env.E2E_MAGIC_LINK_URL_A && process.env.E2E_MAGIC_LINK_URL_B,
);

const COUNT_PATTERN = /(\d+ itens? encontrados?|Nenhum item encontrado)/i;

async function signInAsA(page: Page) {
  await page.goto(process.env.E2E_MAGIC_LINK_URL_A!);
  await expect(
    page.getByRole("heading", { name: "Biblioteca" }),
  ).toBeVisible();
}

test.describe("busca instantânea", () => {
  test.skip(
    !hasRealAuth,
    "Requer E2E_MAGIC_LINK_URL_A/B de contas reais do Supabase Auth.",
  );

  test("digitação, aria-live e seleção por atalho de teclado", async ({
    page,
  }) => {
    await signInAsA(page);

    const searchbox = page.getByRole("searchbox", {
      name: "Buscar na biblioteca",
    });
    const status = page.getByRole("status");

    await expect(searchbox).toBeVisible();
    await expect(status).toContainText(COUNT_PATTERN);

    const results = page.getByTestId("search-result");
    if ((await results.count()) === 0) {
      test.skip(true, "Conta E2E sem itens para validar seleção por teclado.");
    }

    const firstTitle = await results
      .first()
      .locator("span.font-medium")
      .innerText();
    const term = firstTitle.trim().split(/\s+/)[0] ?? firstTitle;

    await searchbox.fill(term);
    await expect(status).toContainText(COUNT_PATTERN);
    await expect(results.first()).toBeVisible();

    await searchbox.press("ArrowDown");
    await searchbox.press("Enter");

    const selectedRegion = page.getByRole("region", {
      name: "Item selecionado",
    });
    await expect(selectedRegion).toBeVisible();
    await expect(selectedRegion.getByRole("heading")).not.toBeEmpty();
  });

  test("combinação com filtro de tag e filtro exato", async ({ page }) => {
    await signInAsA(page);

    const tagSelect = page.getByLabel("Tag");
    const options = tagSelect.locator("option");
    if ((await options.count()) <= 1) {
      test.skip(true, "Conta E2E sem tags para validar filtro combinado.");
    }

    const tagName = (await options.nth(1).innerText()).trim();
    await tagSelect.selectOption({ index: 1 });

    const status = page.getByRole("status");
    await expect(status).toContainText(COUNT_PATTERN);

    await page.getByLabel("Somente esta tag").check();
    await expect(status).toContainText(COUNT_PATTERN);

    const results = page.getByTestId("search-result");
    if ((await results.count()) > 0) {
      await expect(
        page.getByRole("listbox", { name: "Resultados da busca" }),
      ).toContainText(tagName);
    }
  });

  test("paginação por cursor com carregar mais", async ({ page }) => {
    await signInAsA(page);

    const status = page.getByRole("status");
    await expect(status).toContainText(COUNT_PATTERN);

    const loadMore = page.getByRole("button", { name: /carregar mais/i });
    if ((await loadMore.count()) === 0) {
      test.skip(
        true,
        "Conta E2E com 20 itens ou menos; paginação exige mais de uma página.",
      );
    }

    const results = page.getByTestId("search-result");
    const before = await results.count();
    await loadMore.click();
    await expect.poll(async () => results.count()).toBeGreaterThan(before);
  });
});
