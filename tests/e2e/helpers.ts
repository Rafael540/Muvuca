import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

type CspWindow = Window & { __cspViolations?: string[] };

export async function expectNoSeriousA11yViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const blockers = results.violations.filter(
    (violation) =>
      violation.impact === "critical" || violation.impact === "serious",
  );
  expect(
    blockers,
    blockers
      .map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.help} [${violation.nodes
            .map((node) => node.target.join(" "))
            .join(", ")}]`,
      )
      .join("\n"),
  ).toEqual([]);
}

export function trackCspViolations(page: Page): string[] {
  const violations: string[] = [];
  page.addInitScript(() => {
    const target = window as CspWindow;
    target.__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      target.__cspViolations?.push(
        `${event.violatedDirective} ${event.blockedURI}`,
      );
    });
  });
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /content security policy/i.test(message.text())
    ) {
      violations.push(message.text());
    }
  });
  return violations;
}

export async function expectNoCspViolations(
  page: Page,
  tracked: string[],
): Promise<void> {
  const collected = await page.evaluate(
    () => (window as CspWindow).__cspViolations ?? [],
  );
  expect([...tracked, ...collected], "violações de CSP no browser").toEqual([]);
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
}
