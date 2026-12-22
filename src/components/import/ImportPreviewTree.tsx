"use client";

import type { ImportFolder, ImportLink } from "@/features/import/schemas";

type ImportPreviewTreeProps = {
  folders: ImportFolder[];
  links: ImportLink[];
};

export function ImportPreviewTree({ folders, links }: ImportPreviewTreeProps) {
  const childrenByParent = new Map<string | null, ImportFolder[]>();
  for (const folder of folders) {
    const siblings = childrenByParent.get(folder.parentKey) ?? [];
    siblings.push(folder);
    childrenByParent.set(folder.parentKey, siblings);
  }

  const linksByFolder = new Map<string | null, ImportLink[]>();
  for (const link of links) {
    const siblings = linksByFolder.get(link.folderKey) ?? [];
    siblings.push(link);
    linksByFolder.set(link.folderKey, siblings);
  }

  function renderLinks(folderKey: string | null) {
    const folderLinks = linksByFolder.get(folderKey) ?? [];
    if (folderLinks.length === 0) return null;
    return (
      <ul className="mt-1 space-y-1 border-l border-[var(--border)] pl-3">
        {folderLinks.map((link, index) => (
          <li
            key={`${link.normalizedUrl}-${index}`}
            className="text-sm"
            data-testid="preview-link"
          >
            <span className="font-medium">{link.title}</span>{" "}
            <span className="break-all text-xs text-[var(--muted)]">
              {link.url}
            </span>
          </li>
        ))}
      </ul>
    );
  }

  function renderFolder(folder: ImportFolder) {
    const children = childrenByParent.get(folder.key) ?? [];
    return (
      <li key={folder.key} className="text-sm" data-testid="preview-folder">
        <span className="font-medium">
          <span aria-hidden="true" className="mr-1 text-[var(--muted)]">
            #
          </span>
          {folder.name}
        </span>
        <span className="ml-2 text-xs text-[var(--muted)]">
          nível {folder.depth + 1}
        </span>
        {renderLinks(folder.key)}
        {children.length > 0 ? (
          <ul className="mt-1 space-y-1 border-l border-[var(--border)] pl-3">
            {children.map(renderFolder)}
          </ul>
        ) : null}
      </li>
    );
  }

  const rootFolders = childrenByParent.get(null) ?? [];
  const rootLinks = linksByFolder.get(null) ?? [];

  if (folders.length === 0 && links.length === 0) {
    return (
      <p className="text-sm text-[var(--muted)]">
        Nenhuma pasta ou link válido encontrado no arquivo.
      </p>
    );
  }

  return (
    <div
      tabIndex={0}
      aria-label="Árvore de pastas e links da prévia"
      className="max-h-96 overflow-auto rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <ul className="space-y-2">
        {rootFolders.map(renderFolder)}
        {rootLinks.map((link, index) => (
          <li
            key={`root-${link.normalizedUrl}-${index}`}
            className="text-sm"
            data-testid="preview-link"
          >
            <span className="font-medium">{link.title}</span>{" "}
            <span className="break-all text-xs text-[var(--muted)]">
              {link.url}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
