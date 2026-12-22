import { expect, test } from "@playwright/test";

const hasRealAuth = Boolean(
  process.env.E2E_MAGIC_LINK_URL_A && process.env.E2E_MAGIC_LINK_URL_B,
);

test.describe("importação de favoritos HTML", () => {
  test.skip(
    !hasRealAuth,
    "Requer E2E_MAGIC_LINK_URL_A/B de contas reais do Supabase Auth.",
  );

  test("fluxo completo do ImportStepper com duplicata e URL inválida", async ({
    page,
  }) => {
    const token = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const baseUrl = `https://import-e2e.example.com/${token}`;
    const folderRoot = `Trabalho ${token}`;
    const folderChild = `Projetos ${token}`;
    const fixture = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
  <DT><H3 ADD_DATE="1">${folderRoot}</H3>
  <DL><p>
    <DT><A HREF="${baseUrl}/um">Link Um</A>
    <DT><H3>${folderChild}</H3>
    <DL><p>
      <DT><A HREF="${baseUrl}/dois?utm_source=e2e">Link Dois</A>
      <DT><A HREF="${baseUrl}/dois">Link Dois Duplicado</A>
      <DT><A HREF="javascript:alert(1)">Perigo</A>
    </DL><p>
  </DL><p>
</DL><p>`;

    await page.goto(process.env.E2E_MAGIC_LINK_URL_A!);
    await expect(
      page.getByRole("link", { name: "Importar", exact: true }).first(),
    ).toBeVisible();
    await page.goto("/importar");
    await expect(
      page.getByRole("heading", { name: "Importar favoritos HTML" }),
    ).toBeVisible();

    await page
      .getByLabel("Arquivo de favoritos HTML")
      .setInputFiles({
        name: "favoritos.html",
        mimeType: "text/html",
        buffer: Buffer.from(fixture, "utf8"),
      });

    await expect(
      page.getByRole("heading", { name: "Prévia da importação" }),
    ).toBeVisible();
    await expect(page.getByRole("status")).toContainText(
      /2 pastas, 3 links válidos, 1 duplicatas e 1 itens rejeitados/,
    );
    await expect(page.getByTestId("preview-folder")).toHaveCount(2);

    const duplicateRow = page.getByTestId("duplicate-row").first();
    await expect(duplicateRow).toContainText("Repetido no arquivo");
    await expect(
      duplicateRow.getByRole("radio", { name: "Pular (padrão)" }),
    ).toBeChecked();
    await duplicateRow
      .getByRole("radio", { name: "Associar novas tags ao item importado" })
      .check();
    await expect(
      duplicateRow.getByRole("radio", { name: "Associar novas tags ao item importado" }),
    ).toBeChecked();
    await duplicateRow.getByRole("radio", { name: "Pular (padrão)" }).check();

    await page
      .getByRole("button", { name: "Continuar para confirmação" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Confirmar importação" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Confirmar importação" }).click();

    await expect(
      page.getByRole("heading", { name: "Importação concluída" }),
    ).toBeVisible();
    const counts = page.getByTestId("import-result-count");
    await expect(counts.nth(0)).toHaveText("2"); // itens importados
    await expect(counts.nth(1)).toHaveText("2"); // tags criadas
    await expect(counts.nth(2)).toHaveText("1"); // duplicatas
    await expect(counts.nth(3)).toHaveText("1"); // erros ignorados
  });
});
