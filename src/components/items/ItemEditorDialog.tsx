"use client";

import { useCallback, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createItemAction,
  updateItemAction,
  type ItemDetail,
} from "@/features/items/actions";
import {
  createItemSchema,
  updateItemSchema,
  type ItemKind,
} from "@/features/items/schemas";
import type { SearchTag } from "@/features/search/schemas";

type Props = {
  open: boolean;
  mode: "create" | "edit";
  item?: ItemDetail | null;
  tags: SearchTag[];
  onClose: () => void;
  onSaved: () => void;
};

type FieldErrors = Partial<
  Record<"title" | "url" | "promptContent" | "description" | "tagIds", string>
>;

function readFieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key === "title" || key === "url" || key === "promptContent" ||
        key === "description" || key === "tagIds") {
      errors[key] ??= issue.message;
    }
  }
  return errors;
}

function ItemEditorDialogInner({
  mode,
  item,
  tags,
  onClose,
  onSaved,
}: Omit<Props, "open">) {
  const initial = mode === "edit" && item ? item : null;
  const [kind, setKind] = useState<ItemKind>(initial?.kind ?? "link");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [promptContent, setPromptContent] = useState(initial?.prompt_content ?? "");
  const [tagIds, setTagIds] = useState<string[]>(initial?.tag_ids ?? []);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [pending, startTransition] = useTransition();
  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) onClose();
    },
    [onClose],
  );

  function toggleTag(id: string) {
    setTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  function handleResult(result: { status: "success" | "error"; message?: string }) {
    if (result.status === "error") {
      setError(result.message ?? "Não foi possível salvar.");
      return;
    }
    onSaved();
    onClose();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const base = {
      title,
      description: description.trim() ? description : null,
      tagIds,
    };

    if (mode === "edit" && item) {
      const payload = kind === "link"
        ? { id: item.id, kind: "link" as const, ...base, url }
        : { id: item.id, kind: "prompt" as const, ...base, promptContent };
      const parsed = updateItemSchema.safeParse(payload);
      if (!parsed.success) {
        setFieldErrors(readFieldErrors(parsed.error.issues));
        setError("Revise os campos e tente novamente.");
        return;
      }
      setFieldErrors({});
      startTransition(async () => handleResult(await updateItemAction(parsed.data)));
      return;
    }

    const payload = kind === "link"
      ? { kind: "link" as const, ...base, url }
      : { kind: "prompt" as const, ...base, promptContent };
    const parsed = createItemSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(readFieldErrors(parsed.error.issues));
      setError("Revise os campos e tente novamente.");
      return;
    }
    setFieldErrors({});
    startTransition(async () => handleResult(await createItemAction(parsed.data)));
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent
        aria-label={mode === "create" ? "Novo item" : "Editar item"}
        className="max-h-[90vh] max-w-2xl overflow-auto"
      >
        <DialogHeader>
          <p className="type-pixel-label text-[var(--muted)]">
            {mode === "create" ? "Novo" : "Edição"}
          </p>
          <DialogTitle>
            {mode === "create" ? "Adicionar item" : "Editar item"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Salve um link ou prompt na sua biblioteca e classifique com tags."
              : "Atualize os dados e as tags deste item."}
          </DialogDescription>
        </DialogHeader>
        <DialogClose />

        <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
          {mode === "create" ? (
            <div className="flex gap-2" role="group" aria-label="Tipo de item">
              {(["link", "prompt"] as const).map((k) => (
                <Button
                  key={k}
                  type="button"
                  size="sm"
                  variant={kind === k ? "secondary" : "outline"}
                  aria-pressed={kind === k}
                  onClick={() => setKind(k)}
                >
                  {k === "link" ? "Link" : "Prompt"}
                </Button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              Tipo: <span className="font-medium text-[var(--foreground)]">{kind === "link" ? "Link" : "Prompt"}</span>
            </p>
          )}

          <Field label="Título" htmlFor="item-title" required error={fieldErrors.title}>
            <Input
              id="item-title"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>

          {kind === "link" ? (
            <Field label="URL" htmlFor="item-url" required error={fieldErrors.url}>
              <Input
                id="item-url"
                required
                type="url"
                maxLength={2000}
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </Field>
          ) : (
            <Field
              label="Conteúdo do prompt"
              htmlFor="item-prompt"
              required
              hint={`${promptContent.length.toLocaleString("pt-BR")} / 50.000 caracteres`}
              error={fieldErrors.promptContent}
            >
              <Textarea
                id="item-prompt"
                required
                maxLength={50000}
                rows={12}
                aria-label="Conteúdo do prompt"
                className="min-h-64 resize-y font-mono"
                value={promptContent}
                onChange={(e) => setPromptContent(e.target.value)}
              />
            </Field>
          )}

          <Field label="Descrição" htmlFor="item-description" error={fieldErrors.description}>
            <Textarea
              id="item-description"
              maxLength={500}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Tags</legend>
            {tags.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Nenhuma tag ainda. Você pode criar tags na barra lateral.</p>
            ) : (
              <div className="flex max-h-40 flex-wrap gap-2 overflow-auto rounded-[var(--radius-md)] border border-[var(--border)] p-2">
                {tags.map((tag) => {
                  const checked = tagIds.includes(tag.id);
                  return (
                    <label
                      key={tag.id}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-full)] border px-2.5 py-1 text-xs focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--focus-ring)] ${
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
            {fieldErrors.tagIds ? (
              <p role="alert" className="text-xs text-[var(--danger)]">{fieldErrors.tagIds}</p>
            ) : null}
          </fieldset>

          {error ? <Alert variant="error">{error}</Alert> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ItemEditorDialog(props: Props) {
  if (!props.open) return null;
  return <ItemEditorDialogInner {...props} />;
}
