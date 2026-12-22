"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import {
  createTagAction,
  deleteTagAction,
  listTagsAction,
  updateTagAction,
  type TagRow,
} from "@/features/tags/actions";
import { TAG_COLOR_LABELS, TAG_COLORS } from "@/features/tags/schemas";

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

const COLOR_DOT: Record<(typeof TAG_COLORS)[number], string> = {
  slate: "bg-slate-400",
  indigo: "bg-indigo-400",
  teal: "bg-teal-400",
  amber: "bg-amber-400",
  rose: "bg-rose-400",
  violet: "bg-violet-400",
};

function collectDescendantIds(tags: TagRow[], rootId: string): Set<string> {
  const byParent = new Map<string | null, TagRow[]>();
  for (const t of tags) {
    const arr = byParent.get(t.parent_id ?? null) ?? [];
    arr.push(t);
    byParent.set(t.parent_id ?? null, arr);
  }
  const out = new Set<string>();
  const stack = [rootId];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const child of byParent.get(cur) ?? []) {
      if (out.has(child.id)) continue;
      out.add(child.id);
      stack.push(child.id);
    }
  }
  return out;
}

function sortTree(tags: TagRow[]): TagRow[] {
  const byParent = new Map<string | null, TagRow[]>();
  for (const t of tags) {
    const key = t.parent_id ?? null;
    const arr = byParent.get(key) ?? [];
    arr.push(t);
    byParent.set(key, arr);
  }
  for (const arr of byParent.values()) arr.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const out: TagRow[] = [];
  const walk = (parentId: string | null) => {
    for (const t of byParent.get(parentId) ?? []) {
      out.push(t);
      walk(t.id);
    }
  };
  walk(null);
  // Orphans (parent missing from list) go at end.
  const seen = new Set(out.map((t) => t.id));
  for (const t of tags) if (!seen.has(t.id)) out.push(t);
  return out;
}

function TagManagerDialogInner({ onClose, onChanged }: Omit<Props, "open">) {
  const [tags, setTags] = useState<TagRow[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, startTransition] = useTransition();

  async function load() {
    setLoading(true);
    const res = await listTagsAction();
    if (res.status === "success") setTags(res.tags);
    else setError(res.message);
    setLoading(false);
  }

  useEffect(() => {
    let alive = true;
    listTagsAction().then((res) => {
      if (!alive) return;
      if (res.status === "success") setTags(res.tags);
      else setError(res.message);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const ordered = useMemo(() => sortTree(tags), [tags]);
  const selected = useMemo(() => tags.find((t) => t.id === selectedId) ?? null, [tags, selectedId]);
  const children = useMemo(() => tags.filter((t) => t.parent_id === selectedId), [tags, selectedId]);
  const parentNameById = useMemo(() => new Map(tags.map((t) => [t.id, t.name])), [tags]);

  const blockedParentIds = useMemo(() => {
    if (mode !== "edit" || !form.id) return new Set<string>();
    const descendants = collectDescendantIds(tags, form.id);
    descendants.add(form.id);
    return descendants;
  }, [tags, mode, form.id]);

  function startCreate(parentId?: string | null) {
    setMode("create");
    setForm({ ...EMPTY_FORM, parentId: parentId ?? "" });
    setSelectedId(null);
    setError(null);
  }

  function startEdit(tag: TagRow) {
    setMode("edit");
    setSelectedId(tag.id);
    setForm({
      id: tag.id,
      name: tag.name,
      color: (TAG_COLORS.includes(tag.color as never) ? tag.color : "slate") as (typeof TAG_COLORS)[number],
      description: tag.description ?? "",
      parentId: tag.parent_id ?? "",
    });
    setError(null);
  }

  function viewTag(tag: TagRow) {
    setSelectedId(tag.id);
    setError(null);
  }

  function reset() {
    setMode("create");
    setForm(EMPTY_FORM);
    setSelectedId(null);
    setError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "edit" && form.parentId && blockedParentIds.has(form.parentId)) {
      setError("Não é possível mover uma tag para dentro da própria subárvore.");
      return;
    }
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
      const savedId = res.id ?? form.id;
      reset();
      await load();
      if (savedId) setSelectedId(savedId);
      onChanged();
    });
  }

  function remove(tag: TagRow) {
    const descendants = collectDescendantIds(tags, tag.id);
    const extra = descendants.size;
    const msg =
      extra > 0
        ? `Excluir "${tag.name}"? Isso removerá também ${extra} tag(ns) filha(s). Os itens serão preservados (apenas as associações com essas tags serão removidas).`
        : `Excluir "${tag.name}"? Os itens serão preservados (apenas a associação com esta tag será removida).`;
    if (!window.confirm(msg)) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteTagAction({ id: tag.id });
      if (res.status === "error") {
        setError(res.message);
        return;
      }
      if (form.id === tag.id || selectedId === tag.id) reset();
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
      <div className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lg">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="type-pixel-label text-[var(--muted)]">Organização</p>
            <h2 className="text-xl font-semibold">Gerenciar tags</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Tags organizam sua biblioteca. Uma tag pode ter uma tag pai e várias filhas.
            </p>
          </div>
          <button type="button" className="text-sm underline" onClick={onClose}>Fechar</button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Tags</h3>
              <button type="button" onClick={() => startCreate(null)} className="text-xs underline">
                Nova tag raiz
              </button>
            </div>

            {loading ? (
              <p className="text-sm text-[var(--muted)]">Carregando tags...</p>
            ) : ordered.length === 0 ? (
              <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border)] p-4">
                <p className="text-sm font-medium">Nenhuma tag ainda.</p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Crie sua primeira tag para organizar links e prompts. Ex.: <span className="font-medium">Skills</span> &gt; <span className="font-medium">Design</span>.
                </p>
              </div>
            ) : (
              <ul className="max-h-[52vh] space-y-1 overflow-auto pr-1" aria-label="Lista de tags">
                {ordered.map((tag) => {
                  const isSelected = selectedId === tag.id;
                  const color = (TAG_COLORS.includes(tag.color as never) ? tag.color : "slate") as (typeof TAG_COLORS)[number];
                  return (
                    <li key={tag.id}>
                      <div
                        className={`flex items-center justify-between gap-2 rounded-[var(--radius-md)] border px-3 py-2 ${
                          isSelected ? "border-[var(--accent)] bg-[var(--surface-muted)]" : "border-[var(--border)]"
                        }`}
                        style={{ marginLeft: `${Math.min(tag.depth, 4) * 14}px` }}
                      >
                        <button type="button" className="min-w-0 flex-1 text-left" onClick={() => viewTag(tag)}>
                          <p className="flex items-center gap-2 truncate text-sm font-medium">
                            <span aria-hidden="true" className={`inline-block size-2.5 rounded-full ${COLOR_DOT[color]}`} />
                            <span className="truncate">{tag.name}</span>
                          </p>
                          <p className="truncate text-xs text-[var(--muted)]">
                            {TAG_COLOR_LABELS[color]}
                            {tag.parent_id ? ` · filha de ${parentNameById.get(tag.parent_id) ?? "tag"}` : " · raiz"}
                          </p>
                        </button>
                        <div className="flex shrink-0 gap-2">
                          <button type="button" className="text-xs underline" onClick={() => startEdit(tag)}>Editar</button>
                          <button type="button" className="text-xs underline text-[var(--danger)]" onClick={() => remove(tag)}>Excluir</button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {selected ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] p-3">
                <p className="text-sm font-semibold">Detalhes</p>
                <p className="mt-1 text-sm"><span className="text-[var(--muted)]">Nome:</span> {selected.name}</p>
                <p className="text-sm"><span className="text-[var(--muted)]">Cor:</span> {TAG_COLOR_LABELS[(TAG_COLORS.includes(selected.color as never) ? selected.color : "slate") as (typeof TAG_COLORS)[number]]}</p>
                <p className="text-sm"><span className="text-[var(--muted)]">Descrição:</span> {selected.description || "Sem descrição."}</p>
                <p className="text-sm"><span className="text-[var(--muted)]">Tag pai:</span> {selected.parent_id ? (parentNameById.get(selected.parent_id) ?? "—") : "Nenhuma (raiz)"}</p>
                <div className="mt-2">
                  <p className="text-sm text-[var(--muted)]">Tags filhas:</p>
                  {children.length === 0 ? (
                    <p className="text-sm">Nenhuma tag filha.</p>
                  ) : (
                    <ul className="mt-1 list-inside list-disc text-sm">
                      {children.map((c) => <li key={c.id}>{c.name}</li>)}
                    </ul>
                  )}
                </div>
                <div className="mt-3">
                  <button type="button" className="text-xs underline" onClick={() => startCreate(selected.id)}>
                    Criar tag filha
                  </button>
                </div>
              </div>
            ) : null}
          </div>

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
                {TAG_COLORS.map((c) => <option key={c} value={c}>{TAG_COLOR_LABELS[c]}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="tag-parent" className="text-sm font-medium">Tag pai</label>
              <select id="tag-parent" value={form.parentId}
                onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value }))}
                className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 text-sm">
                <option value="">(nenhuma — raiz)</option>
                {ordered.filter((t) => !blockedParentIds.has(t.id)).map((t) => (
                  <option key={t.id} value={t.id}>{"— ".repeat(Math.min(t.depth, 4))}{t.name}</option>
                ))}
              </select>
              <p className="text-xs text-[var(--muted)]">A tag não pode virar pai dela mesma nem entrar na própria subárvore.</p>
            </div>
            <div className="space-y-1">
              <label htmlFor="tag-desc" className="text-sm font-medium">Descrição</label>
              <textarea id="tag-desc" maxLength={280} rows={3} value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" />
            </div>

            {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}

            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={pending}
                className="rounded-[var(--radius-md)] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] disabled:opacity-50">
                {pending ? "Salvando..." : mode === "create" ? "Criar tag" : "Salvar alterações"}
              </button>
              {mode === "edit" ? (
                <button type="button" onClick={reset}
                  className="rounded-[var(--radius-md)] border border-[var(--border)] px-4 py-2 text-sm font-medium">
                  Cancelar edição
                </button>
              ) : null}
            </div>

            <p className="text-xs text-[var(--muted)]">
              Ao excluir uma tag pai, a subárvore de tags é removida após confirmação. Os itens são preservados.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export function TagManagerDialog({ open, onClose, onChanged }: Props) {
  if (!open) return null;
  return <TagManagerDialogInner onClose={onClose} onChanged={onChanged} />;
}
