import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TAG_COLOR_LABELS, TAG_COLORS } from "@/features/tags/schemas";

import { Button } from "./button";
import { Input } from "./input";

const colors = [
  ["--primary", "Primária"],
  ["--on-primary", "Texto na primária"],
  ["--background", "Fundo"],
  ["--surface", "Superfície"],
  ["--surface-muted", "Superfície suave"],
  ["--foreground", "Texto"],
  ["--muted", "Texto secundário"],
  ["--border", "Borda"],
  ["--accent", "Acento"],
  ["--accent-hover", "Acento hover"],
  ["--accent-foreground", "Texto no acento"],
  ["--link", "Link"],
  ["--danger", "Perigo"],
  ["--danger-foreground", "Texto no perigo"],
  ["--focus-ring", "Foco"],
];

const tagPalette: Record<(typeof TAG_COLORS)[number], string> = {
  slate: "#94a3b8",
  indigo: "#818cf8",
  teal: "#2dd4bf",
  amber: "#fbbf24",
  rose: "#fb7185",
  violet: "#a78bfa",
};

const spacing = [
  ["--space-1", "4px"],
  ["--space-2", "8px"],
  ["--space-3", "12px"],
  ["--space-4", "16px"],
  ["--space-6", "24px"],
  ["--space-8", "32px"],
  ["--space-12", "48px"],
];

function Foundations() {
  return (
    <div className="w-[min(92vw,56rem)] space-y-8 p-2">
      <section className="space-y-3">
        <p className="type-pixel-label text-[var(--muted)]">Cores semânticas</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {colors.map(([token, label]) => (
            <div key={token} className="space-y-2">
              <div
                className="h-16 rounded-[var(--radius-md)] border border-[var(--border)]"
                style={{ background: `var(${token})` }}
              />
              <p className="text-sm font-medium">{label}</p>
              <p className="type-meta text-[var(--muted)]">{token}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <p className="type-pixel-label text-[var(--muted)]">Paleta de cores (tags)</p>
        <p className="text-sm text-[var(--muted)]">
          Cores permitidas para tags (<code className="type-meta">public.tag_color</code> / <code className="type-meta">TAG_COLORS</code>).
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {TAG_COLORS.map((color) => (
            <div key={color} className="space-y-2">
              <div
                className="h-16 rounded-[var(--radius-md)] border border-[var(--border)]"
                style={{ background: tagPalette[color] }}
              />
              <p className="text-sm font-medium">{TAG_COLOR_LABELS[color]}</p>
              <p className="type-meta text-[var(--muted)]">{color}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <p className="type-pixel-label text-[var(--muted)]">Tipografia</p>
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="space-y-1">
            <p className="type-meta text-[var(--muted)]">Família — Geist Sans (--font-geist-sans)</p>
            <p style={{ fontFamily: "var(--font-geist-sans), sans-serif" }} className="text-2xl">
              ABCDEFGHIJKLMN abcdefghijklmn 0123456789
            </p>
            <p style={{ fontFamily: "var(--font-geist-sans), sans-serif" }} className="text-sm text-[var(--muted)]">
              Uso: body, headings, UI.
            </p>
          </div>
          <div className="space-y-1">
            <p className="type-meta text-[var(--muted)]">Família — Geist Mono (--font-geist-mono)</p>
            <p style={{ fontFamily: "var(--font-geist-mono), monospace" }} className="text-2xl">
              ABCDEFGHIJKLMN abcdefghijklmn 0123456789
            </p>
            <p style={{ fontFamily: "var(--font-geist-mono), monospace" }} className="text-sm text-[var(--muted)]">
              Uso: meta, código, labels pixel/decorativas.
            </p>
          </div>
          <div className="border-t border-[var(--border)] pt-4 space-y-3">
            <p className="type-meta text-[var(--muted)]">Escala / tokens de uso</p>
            <p className="type-display">Display - Muvuca</p>
            <p className="type-heading">Heading - Sua biblioteca visual</p>
            <p className="type-body">Body - Texto principal para leitura confortável e ações do dia a dia.</p>
            <p className="type-meta text-[var(--muted)]">Meta - dominio.com · 16 dez 2026</p>
            <p className="type-pixel-label text-[var(--muted)]">Pixel label - estado / seção</p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <p className="type-pixel-label text-[var(--muted)]">Espaçamento / Radius / Sombra</p>
        <div className="space-y-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          {spacing.map(([token, px]) => (
            <div key={token} className="flex items-center gap-3">
              <span className="type-meta w-24 text-[var(--muted)]">{token}</span>
              <div className="h-3 rounded-full bg-[var(--accent)]" style={{ width: `var(${token})` }} />
              <span className="text-xs text-[var(--muted)]">{px}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-4">
          {[
            ["--radius-sm", "sm"],
            ["--radius-md", "md"],
            ["--radius-lg", "lg"],
            ["--radius-full", "full"],
          ].map(([token, label]) => (
            <div key={token} className="space-y-2 text-center">
              <div
                className="size-16 border border-[var(--border)] bg-[var(--surface-muted)]"
                style={{ borderRadius: `var(${token})` }}
              />
              <p className="type-meta text-[var(--muted)]">{label}</p>
            </div>
          ))}
          <div className="space-y-2 text-center">
            <div className="size-16 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-soft)]" />
            <p className="type-meta text-[var(--muted)]">shadow</p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <p className="type-pixel-label text-[var(--muted)]">Foco / motion / interação</p>
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primário</Button>
            <Button variant="secondary">Secundário</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="max-w-sm">
            <label htmlFor="focus-demo" className="mb-2 block text-sm font-medium">Input (focus visível)</label>
            <Input id="focus-demo" placeholder="Tab para focar" />
          </div>
          <p className="text-sm text-[var(--muted)]">
            Tokens: <span className="type-meta">--transition-fast</span>, <span className="type-meta">--transition-base</span>, <span className="type-meta">--focus-ring</span>. Motion respeita <span className="type-meta">prefers-reduced-motion</span>.
          </p>
        </div>
      </section>
    </div>
  );
}

const meta = {
  title: "Foundations/Tokens",
  component: Foundations,
  parameters: { layout: "padded" },
} satisfies Meta<typeof Foundations>;

export default meta;
type Story = StoryObj<typeof meta>;

export const VisaoGeral: Story = {};
