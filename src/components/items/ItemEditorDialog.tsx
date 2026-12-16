"use client";

import { useState, useTransition } from "react";

import {
  createItemAction,
  updateItemAction,
  type ItemDetail,
} from "@/features/items/actions";
import type { SearchTag } from "@/features/search/schemas";

type Props = {
  open: boolean;
  mode: "create" | "edit";
  item?: ItemDetail | null;
  tags: SearchTag[];
  onClose: () => void;
  onSaved: () => void;
};

type Kind = "link" | "prompt";

function ItemEditorDialogInner({
  mode,
  item,
  tags,
  onClose,
  onSaved,
}: Omit<Props, "open">) {
  const initial = mode === "edit" && item ? item : null;
  const [kind, setKind] = useState<Kind>(initial?.kind ?? "link");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [promptContent, setPromptContent] = useState(initial?.prompt_content ?? "");
  const [tagIds, setTagIds] = useState<string[]>(initial?.tag_ids ?? []);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggleTag(id: string) {
    setTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const base = {
        title,
        description: description.trim() ? description : null,
        tagIds,
      };

      const result =
        mode === "edit" && item
          ? await updateItemAction(
              kind === "link"
                ? { id: item.id, kind: "link", ...base, url }
                : { id: item.id, kind: "prompt", ...base, promptContent },
            )
          : await createItemAction(
              kind === "link"
                ? { kind: "link", ...base, url }
                : { kind: "prompt", ...base, promptContent },
            );

      if (result.status === "error") {
        setError(result.message);
        return;
      }
      onSaved();
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "create" ? "Novo item" : "Editar item"}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lg">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="type-pixel-label text-[var(--muted)]">
              {mode === "create" ? "Novo" : "Edição"}
            </p>
            <h2 className="text-xl font-semibold">
              {mode === "create" ? "Adicionar item" : "Editar item"}
            </h2>
          </div>
          <button type="button" className="text-sm underline" onClick={onClose}>
            Fechar
          </button>
        </div>

        <form className="space-y-4" onSubmit={submit}>
          {mode === "create" ? (
            <div className="flex gap-2">
              {(["link", "prompt"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`rounded-[var(--radius-md)] border px-3 py-1.5 text-sm font-medium ${
                    kind === k
                      ? "border-[var(--accent)] bg-[var(--surface-muted)]"
                      : "border-[var(--border)]"
                  }`}
                  aria-pressed={kind === k}
                >
                  {k === "link" ? "Link" : "Prompt"}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              Tipo: <span className="font-medium text-[var(--foreground)]">{kind === "link" ? "Link" : "Prompt"}</span>
            </p>
          )}

          <div className="space-y-1">
            <label htmlFor="item-title" className="text-sm font-medium">Título *</label>
            <input
              id="item-title"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
            />
          </div>

          {kind === "link" ? (
            <div className="space-y-1">
              <label htmlFor="item-url" className="text-sm font-medium">URL *</label>
              <input
                id="item-url"
                required
                type="url"
                maxLength={2000}
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
              />
            </div>
          ) : (
            <div className="space-y-1">
              <label htmlFor="item-prompt" className="text-sm font-medium">Conteúdo do prompt *</label>
              <textarea
                id="item-prompt"
                required
                maxLength={50000}
                rows={8}
                value={promptContent}
                onChange={(e) => setPromptContent(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 py-2 font-mono text-sm"
              />
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="item-description" className="text-sm font-medium">Descrição</label>
            <textarea
              id="item-description"
              maxLength={500}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Tags</p>
            {tags.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Nenhuma tag ainda. Você pode criar tags na barra lateral.</p>
            ) : (
              <div className="flex max-h-40 flex-wrap gap-2 overflow-auto rounded-[var(--radius-md)] border border-[var(--border)] p-2">
                {tags.map((tag) => {
                  const checked = tagIds.includes(tag.id);
                  return (
                    <label
                      key={tag.id}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-full)] border px-2.5 py-1 text-xs ${
                        checked ? "border-[var(--accent)] bg-[var(--surface-muted)]" : "border-[var(--border)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTag(tag.id)}
                        className="sr-only"
                      />
                      <span aria-hidden="true">{checked ? "●" : "○"}</span>
                      {tag.name}
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[var(--radius-md)] border border-[var(--border)] px-4 py-2 text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-[var(--radius-md)] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] disabled:opacity-50"
            >
              {pending ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ItemEditorDialog(props: Props) {
  if (!props.open) return null;
  return <ItemEditorDialogInner {...props} />;
}
