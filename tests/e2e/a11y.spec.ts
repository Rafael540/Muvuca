import { expect, test } from "@playwright/test";

import {
  expectNoCspViolations,
  expectNoHorizontalOverflow,
  expectNoSeriousA11yViolations,
  trackCspViolations,
} from "./helpers";

test.describe("acessibilidade e runtime público", () => {
  test("login: axe, CSP sem violações, teclado e foco visível", async ({
    page,
  }) => {
    const csp = trackCspViolations(page);
    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: "Entrar na Muvuca" }),
    ).toBeVisible();

    await expectNoSeriousA11yViolations(page);
    await expectNoCspViolations(page, csp);

    await page.keyboard.press("Tab");
    const firstFocus = await page.evaluate(() => ({
      id: document.activeElement?.id,
      outlineStyle: getComputedStyle(document.activeElement as Element)
        .outlineStyle,
      outlineWidth: getComputedStyle(document.activeElement as Element)
        .outlineWidth,
    }));
    expect(firstFocus).toMatchObject({
      id: "email",
      outlineStyle: "solid",
      outlineWidth: "2px",
    });

    await page.keyboard.press("Tab");
    const secondFocus = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      outlineStyle: getComputedStyle(document.activeElement as Element)
        .outlineStyle,
      outlineWidth: getComputedStyle(document.activeElement as Element)
        .outlineWidth,
    }));
    expect(secondFocus).toMatchObject({
      tag: "BUTTON",
      outlineStyle: "solid",
      outlineWidth: "2px",
    });
  });

  test("rota privada sem sessão redireciona para login com segurança", async ({
    page,
  }) => {
    const csp = trackCspViolations(page);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("heading", { name: "Entrar na Muvuca" }),
    ).toBeVisible();
    await expectNoCspViolations(page, csp);
    await expectNoHorizontalOverflow(page);
  });

  test("responsivo em 320px, 768px e desktop sem overflow e sem violações", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 320, height: 720 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/login");
      await expectNoHorizontalOverflow(page);
      await expectNoSeriousA11yViolations(page);
    }
  });

  test("prefers-reduced-motion reduz transições", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/login");
    const durations = await page.evaluate(() => {
      const button = document.querySelector("button");
      if (!button) return null;
      const style = getComputedStyle(button);
      return {
        transition: style.transitionDuration,
        animation: style.animationDuration,
      };
    });
    expect(durations).not.toBeNull();
    const transitionSeconds = parseFloat(durations!.transition.split(",")[0]!);
    const animationSeconds = parseFloat(durations!.animation.split(",")[0]!);
    expect(transitionSeconds).toBeLessThanOrEqual(0.01);
    expect(animationSeconds).toBeLessThanOrEqual(0.01);
  });
});
