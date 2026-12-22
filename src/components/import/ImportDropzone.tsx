"use client";

import { useId, useState } from "react";

type ImportDropzoneProps = {
  busy: boolean;
  onFileSelected: (file: File) => void;
};

export function ImportDropzone({ busy, onFileSelected }: ImportDropzoneProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (file) onFileSelected(file);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!busy) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (!busy) handleFiles(event.dataTransfer.files);
      }}
      className={`rounded-[var(--radius)] border-2 border-dashed p-6 text-center transition-colors ${
        dragging
          ? "border-[var(--accent)] bg-[var(--surface)]"
          : "border-[var(--border)] bg-[var(--surface)]"
      }`}
    >
      <label
        htmlFor={inputId}
        className="block cursor-pointer space-y-2 rounded-[var(--radius)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[var(--focus-ring)]"
      >
        <input
          id={inputId}
          type="file"
          accept=".html,text/html"
          aria-label="Arquivo de favoritos HTML"
          disabled={busy}
          className="sr-only"
          onChange={(event) => {
            handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <span className="block text-base font-medium">
          Selecione o arquivo HTML de favoritos
        </span>
        <span className="block text-sm text-[var(--muted)]">
          Exportado pelo Chrome, Firefox ou Safari. Formato .html, até 5 MB.
        </span>
        <span className="mt-3 inline-block rounded-[var(--radius)] border border-[var(--border)] px-4 py-2 text-sm font-medium">
          Escolher arquivo
        </span>
      </label>
      <p className="mt-3 text-xs text-[var(--muted)]" aria-live="polite">
        {dragging
          ? "Solte o arquivo para analisar."
          : "Você também pode arrastar e soltar o arquivo aqui."}
      </p>
    </div>
  );
}
