import { expect, test } from "@playwright/test";

import {
  expectNoCspViolations,
  expectNoHorizontalOverflow,
  expectNoSeriousA11yViolations,
  trackCspViolations,
} from "./helpers";

const hasRealAuth = Boolean(
  process.env.E2E_MAGIC_LINK_URL_A && process.env.E2E_MAGIC_LINK_URL_B,
);

test.describe("release: tema, acessibilidade e responsividade autenticados", () => {
  test.skip(
    !hasRealAuth,
    "Requer E2E_MAGIC_LINK_URL_A/B de contas reais do Supabase Auth.",
  );

  test("tema alterna, persiste no cookie e páginas privadas passam no axe/CSP", async ({
    page,
  }) => {
    const csp = trackCspViolations(page);
    await page.goto(process.env.E2E_MAGIC_LINK_URL_A!);
    await expect(
      page.getByRole("heading", { name: "Biblioteca" }),
    ).toBeVisible();

    const toggle = page.getByTestId("theme-toggle");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    for (const path of ["/", "/favoritos", "/arquivo", "/importar"]) {
      await page.goto(path);
      await expectNoSeriousA11yViolations(page);
      await expectNoHorizontalOverflow(page);
    }
    await expectNoCspViolations(page, csp);
  });

  test("navegação por teclado inclui skip link e foco visível", async ({
    page,
  }) => {
    await page.goto(process.env.E2E_MAGIC_LINK_URL_A!);
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", {
      name: "Pular para o conteúdo principal",
    });
    await expect(skip).toBeFocused();
    const outline = await skip.evaluate((element) => {
      const style = getComputedStyle(element);
      return { style: style.outlineStyle, width: style.outlineWidth };
    });
    expect(outline).toEqual({ style: "solid", width: "2px" });
    await page.keyboard.press("Enter");
    await expect(page.locator("#conteudo-principal")).toBeFocused();
  });

  test("320px, 768px e desktop mantêm páginas privadas sem overflow", async ({
    page,
  }) => {
    await page.goto(process.env.E2E_MAGIC_LINK_URL_A!);
    for (const viewport of [
      { width: 320, height: 720 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/importar");
      await expectNoHorizontalOverflow(page);
      await expectNoSeriousA11yViolations(page);
    }
  });
});
