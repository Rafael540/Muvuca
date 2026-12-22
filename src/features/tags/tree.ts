import type { SearchTag } from "@/features/search/schemas";

export type TagTreeNode = SearchTag & {
  children: TagTreeNode[];
};

export const TAG_NAV_BASE_PATHS = ["/", "/favoritos", "/arquivo"] as const;

function compareNames(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, "pt-BR");
}

function createsCycle(
  tagId: string,
  parentId: string,
  byId: Map<string, SearchTag>,
): boolean {
  const seen = new Set<string>([tagId]);
  let current: string | null | undefined = parentId;
  while (current) {
    if (seen.has(current)) return true;
    seen.add(current);
    current = byId.get(current)?.parent_id ?? null;
  }
  return false;
}

function sortNodes(nodes: TagTreeNode[]): void {
  nodes.sort(compareNames);
  for (const node of nodes) sortNodes(node.children);
}

/** Constrói a árvore a partir de uma lista plana, tolerando órfãos e ciclos. */
export function buildTagTree(tags: SearchTag[]): TagTreeNode[] {
  const byId = new Map<string, SearchTag>();
  const nodes = new Map<string, TagTreeNode>();
  for (const tag of tags) {
    byId.set(tag.id, tag);
    nodes.set(tag.id, { ...tag, children: [] });
  }

  const roots: TagTreeNode[] = [];
  for (const tag of tags) {
    const node = nodes.get(tag.id)!;
    const parentId = tag.parent_id;
    const parent = parentId ? nodes.get(parentId) : undefined;
    if (parent && parentId && !createsCycle(tag.id, parentId, byId)) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  sortNodes(roots);
  return roots;
}

/** Ordem de leitura hierárquica (pai antes dos filhos) para selects e listas. */
export function flattenTagTree(roots: TagTreeNode[]): TagTreeNode[] {
  const out: TagTreeNode[] = [];
  const walk = (nodes: TagTreeNode[], depth: number) => {
    for (const node of nodes) {
      out.push({ ...node, depth });
      walk(node.children, depth + 1);
    }
  };
  walk(roots, 0);
  return out;
}

/** Cadeia da raiz até a tag (inclusive), ou [] se a tag não existir. */
export function getTagAncestors(
  tags: SearchTag[],
  tagId: string,
): SearchTag[] {
  const byId = new Map(tags.map((tag) => [tag.id, tag]));
  const chain: SearchTag[] = [];
  const seen = new Set<string>();
  let current = byId.get(tagId);

  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    chain.unshift(current);
    current = current.parent_id ? byId.get(current.parent_id) : undefined;
  }

  return seen.has(tagId) ? chain : [];
}

export function getTagChildren(tags: SearchTag[], tagId: string): SearchTag[] {
  return tags
    .filter((tag) => tag.parent_id === tagId && tag.id !== tagId)
    .sort(compareNames);
}

export function countTagDescendants(
  tags: SearchTag[],
  tagId: string,
): number {
  const byParent = new Map<string | null | undefined, string[]>();
  for (const tag of tags) {
    const list = byParent.get(tag.parent_id) ?? [];
    list.push(tag.id);
    byParent.set(tag.parent_id, list);
  }

  let count = 0;
  const seen = new Set<string>([tagId]);
  const stack = [...(byParent.get(tagId) ?? [])];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    count += 1;
    stack.push(...(byParent.get(id) ?? []));
  }
  return count;
}

/** Nós cujos filhos devem começar expandidos: raízes com filhas e ancestral da tag ativa. */
export function getDefaultExpandedIds(
  roots: TagTreeNode[],
  activeTagId?: string | null,
): string[] {
  const ids = new Set<string>();
  for (const root of roots) {
    if (root.children.length > 0) ids.add(root.id);
  }
  if (activeTagId) {
    for (const ancestor of getTagAncestors(flattenTagTree(roots), activeTagId)) {
      if (ancestor.id !== activeTagId) ids.add(ancestor.id);
    }
  }
  return [...ids];
}

export function getTagNavBasePath(pathname: string): string {
  return (TAG_NAV_BASE_PATHS as readonly string[]).includes(pathname)
    ? pathname
    : "/";
}

export function buildTagHref(
  basePath: string,
  tagId: string,
  options?: { q?: string; exact?: boolean },
): string {
  const params = new URLSearchParams();
  if (options?.q) params.set("q", options.q);
  params.set("tag", tagId);
  if (options?.exact) params.set("exact", "1");
  const search = params.toString();
  return search ? `${basePath}?${search}` : basePath;
}

type LibraryParamUpdate = {
  q?: string | null;
  tagId?: string | null;
  exact?: boolean;
  kind?: string | null;
  favorite?: boolean | null;
  archived?: boolean | null;
  sort?: string | null;
};

function setOrDelete(params: URLSearchParams, key: string, value: string | null | undefined) {
  if (value === null || value === undefined || value === "") params.delete(key);
  else params.set(key, value);
}

/** Atualiza filtros na query string sem navegar (deep-link/back/forward previsível). */
export function mergeLibraryParams(search: string, update: LibraryParamUpdate): string {
  const params = new URLSearchParams(search);

  if ("q" in update) setOrDelete(params, "q", update.q ?? null);

  if (update.tagId === null) {
    params.delete("tag");
    params.delete("exact");
  } else if (typeof update.tagId === "string") {
    params.set("tag", update.tagId);
    if (!("exact" in update)) params.delete("exact");
  }

  if ("exact" in update) {
    if (update.exact === true && params.has("tag")) params.set("exact", "1");
    else params.delete("exact");
  }

  if ("kind" in update) setOrDelete(params, "kind", update.kind ?? null);
  if ("favorite" in update) {
    if (update.favorite === true) params.set("favorite", "1");
    else if (update.favorite === false) params.set("favorite", "0");
    else params.delete("favorite");
  }
  if ("archived" in update) {
    if (update.archived === true) params.set("archived", "1");
    else if (update.archived === false) params.set("archived", "0");
    else params.delete("archived");
  }
  if ("sort" in update) {
    if (update.sort && update.sort !== "recent") params.set("sort", update.sort);
    else params.delete("sort");
  }

  const next = params.toString();
  return next ? `?${next}` : "";
}

/** Compat: atualiza só tag/exact. */
export function mergeTagParams(
  search: string,
  update: { tagId?: string | null; exact?: boolean },
): string {
  return mergeLibraryParams(search, { tagId: update.tagId, exact: update.exact });
}

export function formatTagCount(count: number): string {
  return `${count} ${count === 1 ? "item" : "itens"}`;
}
