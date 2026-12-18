"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { ItemEditorDialog } from "@/components/items/ItemEditorDialog";
import { LibraryCard } from "@/components/library/LibraryCard";
import { LibraryCardSkeletons } from "@/components/library/LibraryCardSkeletons";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  deleteItemAction,
  getItemAction,
  toggleArchiveAction,
  toggleFavoriteAction,
  type ItemDetail,
} from "@/features/items/actions";
import { searchLibraryAction } from "@/features/search/actions";
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_PAGE_SIZE_DEFAULT,
  type SearchItem,
  type SearchKind,
  type SearchSort,
  type SearchTag,
} from "@/features/search/schemas";

import { FilterBar } from "./FilterBar";
import { SortSelect } from "./SortSelect";

type SearchCommandProps = {
  tags: SearchTag[];
  initialQuery?: string;
  initialKind?: SearchKind;
  initialFavorite?: boolean;
  initialArchived?: boolean;
  initialTagId?: string;
  initialTagExact?: boolean;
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
  initialQuery = "",
  initialKind,
  initialFavorite = false,
  initialArchived = false,
  initialTagId,
  initialTagExact = false,
  initialSort = "recent",
}: SearchCommandProps) {
  const [query, setQuery] = useState(initialQuery);
  const [kind, setKind] = useState<SearchKind | undefined>(initialKind);
  const [favorite, setFavorite] = useState(initialFavorite);
  const [archived, setArchived] = useState(initialArchived);
  const [tagId, setTagId] = useState<string | undefined>(initialTagId);
  const [tagExact, setTagExact] = useState(initialTagExact);
  const [sort, setSort] = useState<SearchSort>(initialSort);

  const [items, setItems] = useState<SearchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<SearchStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectedItem, setSelectedItem] = useState<SearchItem | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
  const [editingItem, setEditingItem] = useState<ItemDetail | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionPending, startAction] = useTransition();

  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    const timer = setTimeout(async () => {
      setStatus("loading");
      setErrorMessage(null);
      setLoadMoreError(null);

      const result = await searchLibraryAction({
        q: query,
        kind,
        favorite: favorite ? true : undefined,
        archived,
        tagId,
        tagExact,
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
  }, [query, kind, favorite, archived, tagId, tagExact, sort, reloadToken]);

  function refresh() {
    setReloadToken((value) => value + 1);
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
      tagExact,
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
    setSelectedItem(item);
    setActiveIndex(index);
    setActionError(null);
  }


  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length === 0) return;
      setActiveIndex((current) =>
        current < items.length - 1 ? current + 1 : current,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length === 0) return;
      setActiveIndex((current) => (current <= 0 ? 0 : current - 1));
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
        setSelectedItem(null);
        setActiveIndex(-1);
      }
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

  return (
    <div className="space-y-5">
      <div className="space-y-3">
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
            className="rounded-[var(--radius-md)] bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--accent-foreground)]"
          >
            Novo item
          </button>
        </div>
        <input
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

        <div className="flex flex-wrap items-end justify-between gap-3">
          <FilterBar
            tags={tags}
            kind={kind}
            favorite={favorite}
            archived={archived}
            tagId={tagId}
            tagExact={tagExact}
            disabled={loadingMore}
            onKindChange={setKind}
            onFavoriteChange={setFavorite}
            onArchivedChange={setArchived}
            onTagIdChange={(value) => {
              setTagId(value);
              if (!value) setTagExact(false);
            }}
            onTagExactChange={setTagExact}
          />
          <SortSelect value={sort} disabled={loadingMore} onChange={setSort} />
        </div>
      </div>

      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="text-sm text-[var(--muted)]"
      >
        {statusMessage}
      </p>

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
        <EmptyState
          title="Nada encontrado por aqui"
          description="Tente outro termo, ajuste os filtros ou crie seu primeiro item."
          actionLabel="Novo item"
          onAction={openCreate}
        />
      ) : null}

      {items.length > 0 ? (
        <ul
          id="search-results"
          role="listbox"
          aria-label="Resultados da busca"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
        >
          {items.map((item, index) => {
            const isActive = activeIndex === index;
            const isSelected = selectedItem?.id === item.id;
            return (
              <li key={item.id} role="presentation" className="h-full">
                <LibraryCard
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
                      setSelectedItem(null);
                    }
                    return result;
                  });
                }}
                className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-red-600 disabled:opacity-50"
              >
                Excluir
              </button>
              <button
                type="button"
                className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-medium"
                onClick={() => {
                  setSelectedItem(null);
                  setActiveIndex(-1);
                }}
              >
                Fechar
              </button>
            </div>
          </div>

          {actionError ? <p role="alert" className="text-sm text-red-600">{actionError}</p> : null}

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
              <pre className="whitespace-pre-wrap break-words rounded-[var(--radius)] bg-[var(--background)] p-3 text-sm">
                {selectedItem.prompt_preview}
              </pre>
              <button
                type="button"
                className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-medium"
                onClick={async () => {
                  try {
                    const full = await getItemAction({ id: selectedItem.id });
                    const text =
                      full.status === "success"
                        ? (full.item.prompt_content ?? selectedItem.prompt_preview)
                        : selectedItem.prompt_preview;
                    await navigator.clipboard.writeText(text);
                    setActionError(null);
                  } catch {
                    setActionError("Não foi possível copiar o prompt.");
                  }
                }}
              >
                Copiar prompt
              </button>
            </div>
          ) : null}

          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--muted)]">Tags</p>
            {selectedItem.tags.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Sem tags.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {selectedItem.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="rounded-[var(--radius-full)] bg-[var(--surface-muted)] px-2 py-0.5 text-xs text-[var(--foreground)]"
                  >
                    #{tag.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : null}

      <ItemEditorDialog
        open={editorOpen}
        mode={editorMode}
        item={editingItem}
        tags={tags}
        onClose={() => setEditorOpen(false)}
        onSaved={refresh}
      />
    </div>
  );
}
