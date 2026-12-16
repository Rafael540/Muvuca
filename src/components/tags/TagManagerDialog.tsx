"use client";

import { useEffect, useState, useTransition } from "react";

import {
  createTagAction,
  deleteTagAction,
  listTagsAction,
  updateTagAction,
  type TagRow,
} from "@/features/tags/actions";
import { TAG_COLORS } from "@/features/tags/schemas";

type Props = {
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
};

const EMPTY_FORM = {
  id: "",
  name: "",
  color: "slate" as (typeof TAG_COLORS)[number],
  description: "",
  parentId: "",
};

function TagManagerDialogInner({
  onClose,
  onChanged,
}: Omit<Props, "open">) {
  const [tags, setTags] = useState<TagRow[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function load() {
    const res = await listTagsAction();
    if (res.status === "success") setTags(res.tags);
    else setError(res.message);
  }

  useEffect(() => {
    let alive = true;
    listTagsAction().then((res) => {
      if (!alive) return;
      if (res.status === "success") setTags(res.tags);
      else setError(res.message);
    });
    return () => {
      alive = false;
    };
  }, []);

  function startEdit(tag: TagRow) {
    setMode("edit");
    setForm({
      id: tag.id,
      name: tag.name,
      color: (TAG_COLORS.includes(tag.color as never) ? tag.color : "slate") as (typeof TAG_COLORS)[number],
      description: tag.description ?? "",
      parentId: tag.parent_id ?? "",
    });
    setError(null);
  }

  function reset() {
    setMode("create");
    setForm(EMPTY_FORM);
    setError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const payload = {
        name: form.name,
        color: form.color,
        description: form.description.trim() ? form.description : null,
        parentId: form.parentId || null,
      };
      const res =
        mode === "create"
          ? await createTagAction(payload)
          : await updateTagAction({ id: form.id, ...payload });
      if (res.status === "error") {
        setError(res.message);
        return;
      }
      reset();
      await load();
      onChanged();
    });
  }

  function remove(id: string) {
    if (!window.confirm("Excluir esta tag? A subárvore de tags será removida e os itens serão preservados.")) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteTagAction({ id });
      if (res.status === "error") {
        setError(res.message);
        return;
      }
      if (form.id === id) reset();
      await load();
      onChanged();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Gerenciar tags"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lg">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="type-pixel-label text-[var(--muted)]">Organização</p>
            <h2 className="text-xl font-semibold">Gerenciar tags</h2>
          </div>
          <button type="button" className="text-sm underline" onClick={onClose}>Fechar</button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <form className="space-y-3" onSubmit={submit}>
            <h3 className="text-sm font-semibold">{mode === "create" ? "Nova tag" : "Editar tag"}</h3>
            <div className="space-y-1">
              <label htmlFor="tag-name" className="text-sm font-medium">Nome *</label>
              <input id="tag-name" required maxLength={80} value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 text-sm" />
            </div>
            <div className="space-y-1">
              <label htmlFor="tag-color" className="text-sm font-medium">Cor</label>
              <select id="tag-color" value={form.color}
                onChange={(e) => setForm((f) => ({ ...f, color: e.target.value as typeof form.color }))}
                className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 text-sm">
                {TAG_COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="tag-parent" className="text-sm font-medium">Tag pai</label>
              <select id="tag-parent" value={form.parentId}
                onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value }))}
                className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 text-sm">
                <option value="">(raiz)</option>
                {tags.filter((t) => t.id !== form.id).map((t) => (
                  <option key={t.id} value={t.id}>{"— ".repeat(Math.min(t.depth, 4))}{t.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="tag-desc" className="text-sm font-medium">Descrição</label>
              <textarea id="tag-desc" maxLength={280} rows={3} value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" />
            </div>
            {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
            <div className="flex gap-2">
              <button type="submit" disabled={pending}
                className="rounded-[var(--radius-md)] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] disabled:opacity-50">
                {pending ? "Salvando..." : mode === "create" ? "Criar tag" : "Salvar tag"}
              </button>
              {mode === "edit" ? (
                <button type="button" onClick={reset}
                  className="rounded-[var(--radius-md)] border border-[var(--border)] px-4 py-2 text-sm font-medium">
                  Cancelar edição
                </button>
              ) : null}
            </div>
          </form>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Tags existentes</h3>
            {tags.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Nenhuma tag criada.</p>
            ) : (
              <ul className="max-h-[50vh] space-y-1 overflow-auto pr-1">
                {tags.map((tag) => (
                  <li key={tag.id} className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        <span className="text-[var(--muted)]">{"— ".repeat(Math.min(tag.depth, 4))}</span>
                        {tag.name}
                      </p>
                      <p className="text-xs text-[var(--muted)]">{tag.color}{tag.description ? ` · ${tag.description}` : ""}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" className="text-xs underline" onClick={() => startEdit(tag)}>Editar</button>
                      <button type="button" className="text-xs underline text-red-600" onClick={() => remove(tag.id)}>Excluir</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TagManagerDialog({ open, onClose, onChanged }: Props) {
  if (!open) return null;
  return <TagManagerDialogInner onClose={onClose} onChanged={onChanged} />;
}
