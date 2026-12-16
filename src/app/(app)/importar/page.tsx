import { ImportStepper } from "@/components/import/ImportStepper";

export default function ImportPage() {
  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <p className="type-pixel-label text-[var(--muted)]">Trazer favoritos</p>
        <h1 className="type-display">Importar</h1>
      </div>
      <ImportStepper />
    </section>
  );
}
