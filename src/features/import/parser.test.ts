import { describe, expect, it } from "vitest";

import {
  ImportParseError,
  MAX_IMPORT_BYTES,
  parseBookmarksHtml,
} from "./parser";
import {
  extractImportDomain,
  normalizeImportUrl,
  validateImportUrl,
} from "./url";

function expectParseError(code: string, input: string) {
  try {
    parseBookmarksHtml(input);
    throw new Error("parse deveria ter falhado");
  } catch (error) {
    expect(error).toBeInstanceOf(ImportParseError);
    expect((error as ImportParseError).code).toBe(code);
  }
}

function nestFolders(depth: number, deepestLink = true): string {
  let html = "<!DOCTYPE NETSCAPE-Bookmark-file-1><DL><p>";
  for (let level = 0; level < depth; level += 1) {
    html += `<DT><H3>Pasta ${level}</H3><DL><p>`;
  }
  if (deepestLink) {
    html +=
      '<DT><A HREF="https://example.com/deep" ADD_DATE="1">Link profundo</A>';
  }
  for (let level = 0; level < depth; level += 1) {
    html += "</DL><p>";
  }
  html += "</DL><p>";
  return html;
}

describe("parser de favoritos HTML", () => {
  it("preserva hierarquia Netscape, entidades e URLs normalizadas", () => {
    const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
      <META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
      <TITLE>Bookmarks</TITLE>
      <H1>Bookmarks</H1>
      <DL><p>
        <DT><H3 ADD_DATE="1">Trabalho</H3>
        <DL><p>
          <DT><H3>Projetos</H3>
          <DL><p>
            <DT><A HREF="https://Example.COM:443/Path/?utm_source=x&amp;b=2&amp;a=1#frag">Meu &amp; link</A>
            <DT><A HREF="https://second.example/docs">Segundo</A>
          </DL><p>
        </DL><p>
        <DT><A HREF="https://root.example/">Raiz</A>
      </DL><p>`;

    const parsed = parseBookmarksHtml(html);

    expect(parsed.tree.folders).toEqual([
      { key: "f1", name: "Trabalho", parentKey: null, depth: 0 },
      { key: "f2", name: "Projetos", parentKey: "f1", depth: 1 },
    ]);
    expect(parsed.tree.links).toHaveLength(3);
    expect(parsed.tree.links[0]).toMatchObject({
      title: "Meu & link",
      folderKey: "f2",
      normalizedUrl: "https://example.com/Path?a=1&b=2",
      domain: "example.com:443",
    });
    expect(parsed.tree.links[1]).toMatchObject({
      title: "Segundo",
      folderKey: "f2",
    });
    expect(parsed.tree.links[2]).toMatchObject({
      title: "Raiz",
      folderKey: null,
    });
    expect(parsed.stats).toEqual({
      folders: 2,
      links: 3,
      rejected: 0,
      flattenedFolders: 0,
    });
  });

  it("fecha tags abertas em HTML malformado estilo Netscape", () => {
    const html = `<DL><p>
      <DT><H3>Pasta aberta
      <DL><p>
        <DT><A HREF="https://example.com/a">Titulo A
        <DT><A HREF="https://example.com/b">Titulo B
      </DL>
      <DT><A HREF="https://example.com/c">Titulo C
    `;

    const parsed = parseBookmarksHtml(html);

    expect(parsed.tree.folders).toHaveLength(1);
    expect(parsed.tree.folders[0]?.name).toBe("Pasta aberta");
    expect(parsed.tree.links.map((link) => link.title)).toEqual([
      "Titulo A",
      "Titulo B",
      "Titulo C",
    ]);
    expect(parsed.tree.links[0]?.folderKey).toBe("f1");
    expect(parsed.tree.links[1]?.folderKey).toBe("f1");
    expect(parsed.tree.links[2]?.folderKey).toBeNull();
  });

  it("descarta script, style, atributos on* e URLs unsafe/data", () => {
    const html = `<DL><p>
      <script>document.write('<a href="https://evil.example/">Evil</a>')</script>
      <style>a { color: red; }</style>
      <DT><A HREF="javascript:alert(1)" onclick="steal()">JS</A>
      <DT><A HREF="data:text/html;base64,PHNjcmlwdD4=">Data</A>
      <DT><A HREF="java&#115;cript:alert(2)">Entidade JS</A>
      <DT><A HREF="https://ok.example/Path" onload="alert(1)" onmouseover="x">Ok</A>
    </DL>`;

    const parsed = parseBookmarksHtml(html);

    expect(parsed.tree.links).toHaveLength(1);
    expect(parsed.tree.links[0]).toMatchObject({
      title: "Ok",
      url: "https://ok.example/Path",
      folderKey: null,
    });
    expect(parsed.tree.rejected).toEqual([
      { reason: "unsafe_url" },
      { reason: "unsafe_url" },
      { reason: "unsafe_url" },
    ]);
    expect(JSON.stringify(parsed)).not.toContain("evil.example");
    expect(JSON.stringify(parsed)).not.toContain("steal()");
    expect(JSON.stringify(parsed)).not.toContain("PHNjcmlwdD4");
  });

  it("rejeita URLs ausentes, inválidas e esquemas não http(s)", () => {
    const html = `<DL><p>
      <DT><A>Sem href</A>
      <DT><A HREF="   ">Vazio</A>
      <DT><A HREF="ftp://example.com/file">FTP</A>
      <DT><A HREF="file:///etc/passwd">Arquivo</A>
      <DT><A HREF="https://exa mple.com/">Espaço</A>
      <DT><A HREF="https://example.com/${"a".repeat(2100)}">Longa</A>
      <DT><A HREF="https://valido.example/">Válido</A>
    </DL>`;

    const parsed = parseBookmarksHtml(html);

    expect(parsed.tree.links).toHaveLength(1);
    expect(parsed.tree.rejected).toEqual([
      { reason: "missing_url" },
      { reason: "missing_url" },
      { reason: "unsafe_url" },
      { reason: "unsafe_url" },
      { reason: "invalid_url" },
      { reason: "invalid_url" },
    ]);
  });

  it("achata pastas além do nível 5 no nível 5 e avisa", () => {
    const parsed = parseBookmarksHtml(nestFolders(7));

    expect(parsed.tree.folders).toHaveLength(6);
    expect(parsed.tree.folders.map((folder) => folder.depth)).toEqual([
      0, 1, 2, 3, 4, 5,
    ]);
    expect(parsed.stats.flattenedFolders).toBe(1);
    expect(parsed.tree.links).toHaveLength(1);
    expect(parsed.tree.links[0]?.folderKey).toBe("f6");
  });

  it("rejeita arquivo acima de 5 MB", () => {
    expectParseError("file_too_large", "a".repeat(MAX_IMPORT_BYTES + 1));
  });

  it("rejeita árvore com mais de 25.000 nós", () => {
    const anchor = '<DT><A HREF="https://example.com/x">T</A>';
    expectParseError("node_limit_exceeded", anchor.repeat(25001));
  });

  it("rejeita aninhamento patológico de parser", () => {
    expectParseError(
      "nesting_limit_exceeded",
      "<DL>".repeat(70) + "<DT><A HREF=\"https://example.com/\">X</A>",
    );
  });

  it("rejeita arquivo vazio", () => {
    expectParseError("empty_file", "   \n\t ");
  });
});

describe("normalização de URL de importação", () => {
  it("espelha normalize_url do banco", () => {
    expect(
      normalizeImportUrl("https://Example.COM:443/Path/?b=2&utm_source=x&a=1#frag"),
    ).toBe("https://example.com/Path?a=1&b=2");
    expect(normalizeImportUrl("http://Example.com:80/")).toBe(
      "http://example.com/",
    );
    expect(normalizeImportUrl("http://example.com:8080/a/?fbclid=1&gclid=2")).toBe(
      "http://example.com:8080/a",
    );
    expect(normalizeImportUrl("https://example.com/a?x=1&x=2")).toBe(
      "https://example.com/a?x=1&x=2",
    );
  });

  it("extrai domínio como extract_domain", () => {
    expect(extractImportDomain("https://A.Example.com/Path/?q=1#x")).toBe(
      "a.example.com",
    );
    expect(extractImportDomain("ftp://example.com")).toBeNull();
  });

  it("valida allowlist http(s) e rejeita payloads maliciosos", () => {
    expect(validateImportUrl("https://example.com").ok).toBe(true);
    expect(validateImportUrl("javascript:alert(1)")).toEqual({
      ok: false,
      reason: "unsafe_url",
    });
    expect(validateImportUrl("data:text/html,<script>")).toEqual({
      ok: false,
      reason: "unsafe_url",
    });
    expect(validateImportUrl("https://example.com/\u0000x")).toEqual({
      ok: false,
      reason: "unsafe_url",
    });
    expect(validateImportUrl("")).toEqual({
      ok: false,
      reason: "missing_url",
    });
    expect(validateImportUrl("http://")).toEqual({
      ok: false,
      reason: "invalid_url",
    });
  });
});
