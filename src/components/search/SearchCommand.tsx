"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { ItemEditorDialog } from "@/components/items/ItemEditorDialog";
import { LibraryCard } from "@/components/library/LibraryCard";
import { LibraryCardSkeletons } from "@/components/library/LibraryCardSkeletons";
import { TagGalleryHeader } from "@/components/tags/TagGalleryHeader";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  deleteItemAction,
  getItemAction,
  toggleArchiveAction,
  toggleFavoriteAction,
  type ItemDetail,
} from "@/features/items/actions";
import { isValidTagId } from "@/features/search/page-params";
import { searchLibraryAction } from "@/features/search/actions";
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_PAGE_SIZE_DEFAULT,
  type SearchItem,
  type SearchKind,
  type SearchSort,
  type SearchTag,
} from "@/features/search/schemas";
import {
  buildTagHref,
  buildTagTree,
  countTagDescendants,
  flattenTagTree,
  formatTagCount,
  mergeLibraryParams,
  TAG_NAV_BASE_PATHS,
} from "@/features/tags/tree";

import { FilterBar } from "./FilterBar";
import { SortSelect } from "./SortSelect";

type SearchCommandProps = {
  tags: SearchTag[];
  tagTreeError?: string | null;
  initialQuery?: string;
  initialKind?: SearchKind;
  initialFavorite?: boolean;
  initialArchived?: boolean;
  initialSort?: SearchSort;
};

type SearchStatus = "loading" | "success" | "error";

function buildStatusMessage(
  status: SearchStatus,
  total: number,
  itemCount: number,
): string {
  if (status === "loading") return "Buscando itens...";
  if (status === "error") return "Não foi possível buscar os itens.";
  if (total === 0) return "Nenhum item encontrado.";
  const suffix = total === 1 ? "item encontrado" : "itens encontrados";
  return `${total} ${suffix}. Exibindo ${itemCount}.`;
}

export function SearchCommand({
  tags,
  tagTreeError,
  initialQuery = "",
  initialKind,
  initialFavorite = false,
  initialArchived = false,
  initialSort = "recent",
}: SearchCommandProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTag = searchParams.get("tag");
  const tagId = isValidTagId(rawTag) ? rawTag : undefined;
  const exact = Boolean(tagId) && searchParams.get("exact") === "1";
  const kindParam = searchParams.get("kind");
  const kind =
    kindParam === "link" || kindParam === "prompt" ? kindParam : initialKind;
  const favoriteParam = searchParams.get("favorite");
  const favorite =
    favoriteParam === "1" || favoriteParam === "true"
      ? true
      : favoriteParam === "0" || favoriteParam === "false"
        ? false
        : initialFavorite;
  const archivedParam = searchParams.get("archived");
  const archived =
    archivedParam === "1" || archivedParam === "true"
      ? true
      : archivedParam === "0" || archivedParam === "false"
        ? false
        : initialArchived;
  const sortParam = searchParams.get("sort");
  const sort: SearchSort =
    sortParam === "recent" || sortParam === "updated" || sortParam === "title"
      ? sortParam
      : initialSort;
  const tagBasePath = (TAG_NAV_BASE_PATHS as readonly string[]).includes(pathname)
    ? pathname
    : "/";

  const activeTag = useMemo(
    () => (tagId ? tags.find((tag) => tag.id === tagId) : undefined),
    [tags, tagId],
  );
  const orderedTags = useMemo(() => flattenTagTree(buildTagTree(tags)), [tags]);
  const hasDescendants = tagId ? countTagDescendants(tags, tagId) > 0 : false;

  const [query, setQuery] = useState(initialQuery);

  const [items, setItems] = useState<SearchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<SearchStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectedItem, setSelectedItem] = useState<SearchItem | null>(null);
  const [selectedPromptContent, setSelectedPromptContent] = useState<string | null>(null);
  const [promptLoading, setPromptLoading] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
  const [editingItem, setEditingItem] = useState<ItemDetail | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionPending, startAction] = useTransition();

  const requestIdRef = useRef(0);
  const selectedItemIdRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const searchParamsRef = useRef(searchParams.toString());
  const routerRef = useRef(router);
  const tagBasePathRef = useRef(tagBasePath);

  useEffect(() => {
    searchParamsRef.current = searchParams.toString();
    routerRef.current = router;
    tagBasePathRef.current = tagBasePath;
  }, [searchParams, router, tagBasePath]);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    const timer = setTimeout(async () => {
      const currentParams = new URLSearchParams(searchParamsRef.current);
      const currentQ = currentParams.get("q") ?? "";
      if (query !== currentQ) {
        const search = mergeLibraryParams(searchParamsRef.current, { q: query || null });
        routerRef.current.replace(`${tagBasePathRef.current}${search}`, { scroll: false });
      }
      setStatus("loading");
      setErrorMessage(null);
      setLoadMoreError(null);

      const result = await searchLibraryAction({
        q: query,
        kind,
        favorite: favorite ? true : undefined,
        archived,
        tagId,
        tagExact: exact,
        sort,
        limit: SEARCH_PAGE_SIZE_DEFAULT,
      });

      if (cancelled || requestId !== requestIdRef.current) return;

      if (result.status === "success") {
        setItems(result.items);
        setTotal(result.total);
        setNextCursor(result.nextCursor);
        setStatus("success");
        setActiveIndex(-1);
        setSelectedItem((current) => {
          if (!current) return null;
          return result.items.find((item) => item.id === current.id) ?? null;
        });
        return;
      }

      setItems([]);
      setTotal(0);
      setNextCursor(null);
      setStatus("error");
      setErrorMessage(result.message);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, kind, favorite, archived, tagId, exact, sort, reloadToken]);

  function refresh() {
    setReloadToken((value) => value + 1);
  }

  function replaceParams(update: Parameters<typeof mergeLibraryParams>[1]) {
    const search = mergeLibraryParams(searchParams.toString(), update);
    router.replace(`${tagBasePath}${search}`, { scroll: false });
  }

  /** Tag/exact vivem na URL para que sidebar, breadcrumbs, filtros e voltar estejam sincronizados. */
  function navigateTag(nextTagId: string | null, nextExact?: boolean) {
    replaceParams({ tagId: nextTagId, exact: nextExact });
  }

  function clearFilters() {
    setQuery("");
    replaceParams({
      q: null,
      tagId: null,
      exact: false,
      kind: null,
      favorite: initialFavorite ? true : null,
      archived: initialArchived ? true : null,
      sort: "recent",
    });
  }

  async function handleLoadMore() {
    if (!nextCursor || loadingMore) return;

    const requestId = requestIdRef.current;
    setLoadingMore(true);
    setLoadMoreError(null);

    const result = await searchLibraryAction({
      q: query,
      kind,
      favorite: favorite ? true : undefined,
      archived,
      tagId,
      tagExact: exact,
      sort,
      cursor: nextCursor,
      limit: SEARCH_PAGE_SIZE_DEFAULT,
    });

    if (requestId !== requestIdRef.current) {
      setLoadingMore(false);
      return;
    }

    if (result.status === "success") {
      setItems((previous) => {
        const seen = new Set(previous.map((item) => item.id));
        const additions = result.items.filter((item) => !seen.has(item.id));
        return [...previous, ...additions];
      });
      setTotal(result.total);
      setNextCursor(result.nextCursor);
    } else {
      setLoadMoreError(result.message);
    }

    setLoadingMore(false);
  }

  function selectItem(item: SearchItem, index: number) {
    selectedItemIdRef.current = item.id;
    setSelectedItem(item);
    setActiveIndex(index);
    setActionError(null);
    setCopiedPrompt(false);
    setSelectedPromptContent(null);

    if (item.kind === "prompt") {
      setPromptLoading(true);
      void getItemAction({ id: item.id }).then((result) => {
        if (selectedItemIdRef.current !== item.id) return;
        setPromptLoading(false);
        if (result.status === "success") {
          setSelectedPromptContent(result.item.prompt_content ?? item.prompt_preview);
        } else {
          setSelectedPromptContent(item.prompt_preview);
        }
      });
    } else {
      setPromptLoading(false);
    }
  }

  function focusCard(index: number) {
    if (index < 0 || index >= items.length) return;
    setActiveIndex(index);
    cardRefs.current[index]?.focus();
  }

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length === 0) return;
      setActiveIndex((current) => (current < items.length - 1 ? current + 1 : current));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length === 0) return;
      setActiveIndex((current) => (current <= 0 ? 0 : current - 1));
      return;
    }

    if (event.key === "Home" && items.length > 0) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (event.key === "End" && items.length > 0) {
      event.preventDefault();
      setActiveIndex(items.length - 1);
      return;
    }

    if (event.key === "Enter") {
      if (activeIndex >= 0 && items[activeIndex]) {
        event.preventDefault();
        selectItem(items[activeIndex], activeIndex);
      }
      return;
    }

    if (event.key === "Escape") {
      if (query) {
        setQuery("");
      } else {
        selectedItemIdRef.current = null;
        setSelectedItem(null);
        setSelectedPromptContent(null);
        setActiveIndex(-1);
      }
    }
  }

  function handleListKeyDown(event: React.KeyboardEvent<HTMLUListElement>) {
    const target = event.target as HTMLElement;
    const card = target.closest<HTMLElement>("[data-card-index]");
    const current = card ? Number(card.dataset.cardIndex) : activeIndex;
    if (Number.isNaN(current)) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusCard(Math.min(current + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusCard(Math.max(current - 1, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      focusCard(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusCard(items.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      selectedItemIdRef.current = null;
      setSelectedItem(null);
      setSelectedPromptContent(null);
      setActiveIndex(-1);
      inputRef.current?.focus();
    }
  }

  function openCreate() {
    setActionError(null);
    setEditingItem(null);
    setEditorMode("create");
    setEditorOpen(true);
  }

  function openEdit() {
    if (!selectedItem) return;
    setActionError(null);
    startAction(async () => {
      const result = await getItemAction({ id: selectedItem.id });
      if (result.status === "error") {
        setActionError(result.message);
        return;
      }
      setEditingItem(result.item);
      setEditorMode("edit");
      setEditorOpen(true);
    });
  }

  function runItemAction(fn: () => Promise<{ status: string; message?: string }>) {
    setActionError(null);
    startAction(async () => {
      const result = await fn();
      if (result.status === "error") {
        setActionError(result.message ?? "Não foi possível concluir a ação.");
        return;
      }
      refresh();
    });
  }

  const statusMessage = buildStatusMessage(status, total, items.length);
  const activeItem = activeIndex >= 0 ? items[activeIndex] : undefined;
  const activeFilters: Array<{ key: string; label: string; onClear: () => void }> = [];
  if (query.trim()) {
    activeFilters.push({
      key: "q",
      label: `Busca: ${query.trim()}`,
      onClear: () => {
        setQuery("");
        replaceParams({ q: null });
      },
    });
  }
  if (kind) {
    activeFilters.push({
      key: "kind",
      label: kind === "link" ? "Tipo: Links" : "Tipo: Prompts",
      onClear: () => replaceParams({ kind: null }),
    });
  }
  if (favorite) {
    activeFilters.push({
      key: "favorite",
      label: "Favoritos",
      onClear: () => replaceParams({ favorite: initialFavorite ? false : null }),
    });
  }
  if (archived) {
    activeFilters.push({
      key: "archived",
      label: "Arquivados",
      onClear: () => replaceParams({ archived: initialArchived ? false : null }),
    });
  }
  if (tagId) {
    activeFilters.push({
      key: "tag",
      label: `Tag: ${activeTag?.name ?? "selecionada"}${exact ? " (exata)" : " + filhas"}`,
      onClear: () => navigateTag(null, false),
    });
  } else if (exact) {
    // no-op; exact sem tag não existe
  }
  if (sort !== "recent") {
    const sortLabel =
      sort === "updated" ? "Atualizados" : "A–Z";
    activeFilters.push({
      key: "sort",
      label: `Ordem: ${sortLabel}`,
      onClear: () => replaceParams({ sort: "recent" }),
    });
  }

  const hasExtraFilters = activeFilters.length > 0;

  function emptyStateContent() {
    if (tagId) {
      if (exact && hasDescendants) {
        return {
          title: `Nenhum item direto em ${activeTag?.name ?? "esta tag"}`,
          description:
            "Não há itens associados somente a esta tag. Inclua as tags filhas para ver o conteúdo da subárvore.",
          actionLabel: "Incluir tags filhas",
          onAction: () => navigateTag(tagId, false),
        };
      }
      return {
        title: activeTag
          ? `Nenhum item em ${activeTag.name}`
          : "Nenhum item nesta tag",
        description: hasExtraFilters
          ? "Nenhum item corresponde aos filtros nesta tag. Ajuste a busca ou inclua as tags filhas."
          : "Esta tag e suas filhas ainda não têm itens. Salve um link ou prompt e associe a uma tag.",
        actionLabel: hasExtraFilters ? "Limpar filtros" : "Novo item",
        onAction: hasExtraFilters ? clearFilters : openCreate,
      };
    }

    if (hasExtraFilters) {
      return {
        title: "Nada encontrado por aqui",
        description: "Tente outro termo, ajuste os filtros ou crie seu primeiro item.",
        actionLabel: "Limpar filtros",
        onAction: clearFilters,
      };
    }

    return {
      title: "Sua biblioteca está vazia",
      description: "Salve um link ou prompt para começar a organizar sua memória digital.",
      actionLabel: "Novo item",
      onAction: openCreate,
    };
  }

  return (
    <div className="space-y-5">
      <TagGalleryHeader
        tags={tags}
        activeTagId={tagId}
        basePath={tagBasePath}
        query={query || undefined}
        exact={exact}
        onExactChange={(nextExact) => navigateTag(tagId ?? null, nextExact)}
      />

      {tagTreeError ? (
        <Alert variant="default">{tagTreeError}</Alert>
      ) : null}

      <div className="space-y-3" aria-busy={status === "loading"}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label
            htmlFor="library-search-input"
            className="block text-sm font-medium"
          >
            Buscar na biblioteca
          </label>
          <button
            type="button"
            onClick={openCreate}
            className="rounded-[var(--radius-md)] bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--accent-foreground)] transition-colors duration-150 hover:bg-[var(--accent-hover)] motion-reduce:transition-none"
          >
            Novo item
          </button>
        </div>
        <input
          ref={inputRef}
          id="library-search-input"
          type="search"
          role="searchbox"
          aria-label="Buscar na biblioteca"
          aria-controls="search-results"
          aria-autocomplete="list"
          aria-activedescendant={
            activeItem ? `search-option-${activeItem.id}` : undefined
          }
          maxLength={120}
          autoComplete="off"
          value={query}
          placeholder="Título, descrição, domínio, prompt ou tag"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleInputKeyDown}
          className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)]"
        />

        <div className="flex flex-wrap items-start justify-between gap-3">
          <FilterBar
            tags={orderedTags}
            kind={kind}
            favorite={favorite}
            archived={archived}
            tagId={tagId}
            tagExact={exact}
            disabled={loadingMore}
            onKindChange={(value) => replaceParams({ kind: value ?? null })}
            onFavoriteChange={(value) =>
              replaceParams({ favorite: value ? true : initialFavorite ? false : null })
            }
            onArchivedChange={(value) =>
              replaceParams({ archived: value ? true : initialArchived ? false : null })
            }
            onTagIdChange={(value) => navigateTag(value ?? null)}
            onTagExactChange={(value) => navigateTag(tagId ?? null, value)}
          />
          <SortSelect
            value={sort}
            disabled={loadingMore}
            onChange={(value) => replaceParams({ sort: value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="text-sm text-[var(--muted)]"
        >
          {statusMessage}
        </p>

        {activeFilters.length > 0 ? (
          <div
            aria-label="Filtros ativos"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-xs font-medium text-[var(--muted)]">Filtros ativos:</span>
            {activeFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={filter.onClear}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs text-[var(--foreground)] transition-colors hover:border-[var(--accent)]"
                aria-label={`Remover filtro ${filter.label}`}
              >
                <span>{filter.label}</span>
                <span aria-hidden="true">×</span>
              </button>
            ))}
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-[var(--muted)] underline hover:text-[var(--foreground)]"
            >
              Limpar tudo
            </button>
          </div>
        ) : null}
      </div>

      {status === "error" && errorMessage ? (
        <div
          role="alert"
          className="space-y-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm"
        >
          <p>{errorMessage}</p>
          <button
            type="button"
            className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 font-medium"
            onClick={() => setReloadToken((value) => value + 1)}
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {status === "loading" && items.length === 0 ? <LibraryCardSkeletons /> : null}

      {status === "success" && items.length === 0 ? (
        <EmptyState {...emptyStateContent()} />
      ) : null}

      {items.length > 0 ? (
        <ul
          id="search-results"
          role="listbox"
          aria-label="Resultados da busca"
          onKeyDown={handleListKeyDown}
          onFocusCapture={(event) => {
            const card = (event.target as HTMLElement).closest<HTMLElement>(
              "[data-card-index]",
            );
            if (card) setActiveIndex(Number(card.dataset.cardIndex));
          }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
        >
          {items.map((item, index) => {
            const isActive = activeIndex === index;
            const isSelected = selectedItem?.id === item.id;
            return (
              <li
                key={item.id}
                role="presentation"
                data-card-index={index}
                className="h-full"
              >
                <LibraryCard
                  ref={(element) => {
                    cardRefs.current[index] = element;
                  }}
                  item={item}
                  active={isActive}
                  selected={isSelected}
                  onSelect={() => selectItem(item, index)}
                  onHover={() => setActiveIndex(index)}
                />
              </li>
            );
          })}
        </ul>
      ) : null}

      {loadMoreError ? (
        <div role="alert" className="text-sm text-[var(--foreground)]">
          {loadMoreError}
        </div>
      ) : null}

      {status === "success" && nextCursor ? (
        <button
          type="button"
          disabled={loadingMore}
          onClick={handleLoadMore}
          className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {loadingMore ? "Carregando mais..." : "Carregar mais"}
        </button>
      ) : null}

      {selectedItem ? (
        <section
          aria-label="Item selecionado"
          className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-semibold">{selectedItem.title}</h2>
              <p className="type-meta text-[var(--muted)]">
                {selectedItem.kind === "prompt" ? "Prompt" : "Link"}
                {selectedItem.domain ? ` · ${selectedItem.domain}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={actionPending}
                onClick={openEdit}
                className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-medium disabled:opacity-50"
              >
                Editar
              </button>
              <button
                type="button"
                disabled={actionPending}
                onClick={() =>
                  runItemAction(() =>
                    toggleFavoriteAction({
                      id: selectedItem.id,
                      favorite: !selectedItem.favorite,
                    }),
                  )
                }
                className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-medium disabled:opacity-50"
              >
                {selectedItem.favorite ? "Desfavoritar" : "Favoritar"}
              </button>
              <button
                type="button"
                disabled={actionPending}
                onClick={() =>
                  runItemAction(() =>
                    toggleArchiveAction({
                      id: selectedItem.id,
                      archived: !selectedItem.archived_at,
                    }),
                  )
                }
                className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-medium disabled:opacity-50"
              >
                {selectedItem.archived_at ? "Restaurar" : "Arquivar"}
              </button>
              <button
                type="button"
                disabled={actionPending}
                onClick={() => {
                  if (!window.confirm("Excluir este item permanentemente?")) return;
                  runItemAction(async () => {
                    const result = await deleteItemAction({ id: selectedItem.id });
                    if (result.status === "success") {
                      selectedItemIdRef.current = null;
                      setSelectedItem(null);
                      setSelectedPromptContent(null);
                    }
                    return result;
                  });
                }}
                className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--danger)] disabled:opacity-50"
              >
                Excluir
              </button>
              <button
                type="button"
                className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-medium"
                onClick={() => {
                  selectedItemIdRef.current = null;
                  setSelectedItem(null);
                  setSelectedPromptContent(null);
                  setActiveIndex(-1);
                  inputRef.current?.focus();
                }}
              >
                Fechar
              </button>
            </div>
          </div>

          {actionError ? <p role="alert" className="text-sm text-[var(--danger)]">{actionError}</p> : null}

          {selectedItem.description ? (
            <p className="text-sm text-[var(--muted)]">{selectedItem.description}</p>
          ) : null}

          {selectedItem.kind === "link" && selectedItem.url ? (
            <a
              href={selectedItem.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block break-all text-sm text-[var(--link)] underline"
            >
              {selectedItem.url}
            </a>
          ) : null}

          {selectedItem.kind === "prompt" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--muted)]">Conteúdo do prompt</p>
                <button
                  type="button"
                  className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-medium"
                  onClick={async () => {
                    try {
                      const text = selectedPromptContent ?? selectedItem.prompt_preview;
                      await navigator.clipboard.writeText(text);
                      setActionError(null);
                      setCopiedPrompt(true);
                    } catch {
                      setActionError("Não foi possível copiar o prompt.");
                      setCopiedPrompt(false);
                    }
                  }}
                >
                  Copiar prompt
                </button>
              </div>
              <pre
                aria-label="Conteúdo do prompt"
                className="max-h-[50vh] overflow-auto whitespace-pre-wrap break-words rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-sm"
              >
                {selectedPromptContent ?? selectedItem.prompt_preview}
              </pre>
              {promptLoading ? (
                <p role="status" className="type-meta text-[var(--muted)]">
                  Carregando conteúdo completo...
                </p>
              ) : null}
              {copiedPrompt ? (
                <p role="status" className="type-meta text-[var(--link)]">
                  Prompt copiado.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--muted)]">Tags</p>
            {selectedItem.tags.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Sem tags.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {selectedItem.tags.map((tag) => (
                  <Link
                    key={tag.id}
                    href={buildTagHref(tagBasePath, tag.id, { q: query || undefined })}
                    className="rounded-[var(--radius-full)] bg-[var(--surface-muted)] px-2 py-0.5 text-xs text-[var(--foreground)] underline-offset-2 hover:underline"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {tagId && activeTag && hasDescendants ? (
            <p className="type-meta text-[var(--muted)]">
              Exibindo {exact ? "somente esta tag" : "esta tag e suas filhas"} ·{" "}
              {formatTagCount(exact ? activeTag.exact_count ?? total : activeTag.rollup_count ?? total)}
            </p>
          ) : null}
        </section>
      ) : null}

      <ItemEditorDialog
        open={editorOpen}
        mode={editorMode}
        item={editingItem}
        tags={orderedTags}
        onClose={() => setEditorOpen(false)}
        onSaved={refresh}
      />
    </div>
  );
}
