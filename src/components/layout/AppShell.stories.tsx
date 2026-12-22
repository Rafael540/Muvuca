import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { AppShell } from "./AppShell";

const tags = [
  { id: "1", name: "Design" },
  { id: "2", name: "Pesquisa" },
  { id: "3", name: "Leitura" },
];

const SECTION_COPY: Record<string, { label: string; title: string; description: string }> = {
  "/": { label: "Biblioteca", title: "Seus itens salvos", description: "Links e prompts da sua biblioteca." },
  "/favoritos": { label: "Favoritos", title: "Itens favoritos", description: "Seus itens marcados como favoritos." },
  "/arquivo": { label: "Arquivo", title: "Itens arquivados", description: "Itens que você guardou no arquivo." },
  "/importar": { label: "Importar", title: "Importar favoritos", description: "Traga favoritos do navegador." },
};

function Demo() {
  const [pathname, setPathname] = useState("/");
  const section = SECTION_COPY[pathname] ?? SECTION_COPY["/"]!;

  return (
    <AppShell
      userEmail="rafael@muvuca.app"
      initialTheme="light"
      tags={tags}
      signOutAction={async () => ({ status: "idle" as const })}
    >
      <div key={pathname} style={{ animation: "page-fade 220ms cubic-bezier(0.2, 0, 0, 1)" }} className="space-y-6">
        <div className="space-y-1">
          <p className="type-pixel-label text-[var(--muted)]">{section.label}</p>
          <h1 className="type-display">{section.title}</h1>
          <p className="text-sm text-[var(--muted)]">{section.description}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.entries(SECTION_COPY).map(([href, item]) => (
            <button
              key={href}
              type="button"
              onClick={() => setPathname(href)}
              className={`rounded-[var(--radius-md)] border px-3 py-2 text-sm transition-[background-color,color] duration-150 ${
                pathname === href
                  ? "border-[var(--accent)] bg-[var(--surface-muted)] font-medium"
                  : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {["Guia de acessibilidade", "Prompt de resumo", "Referência visual"].map((title) => (
            <Card key={title}>
              <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>Card básico dentro da área de conteúdo.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[var(--muted)]">Conteúdo curto de exemplo.</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

const meta = {
  title: "Layout/AppShell",
  component: AppShell,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    nextjs: { appDirectory: true, navigation: { pathname: "/", query: {} } },
  },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

const baseArgs = {
  userEmail: "rafael@muvuca.app",
  initialTheme: "light" as const,
  tags,
  signOutAction: async () => ({ status: "idle" as const }),
  children: null,
};

export const Default: Story = {
  args: baseArgs,
  render: () => <Demo />,
};

export const Dark: Story = {
  args: { ...baseArgs, initialTheme: "dark" },
  globals: { theme: "dark" },
  render: () => <Demo />,
};
