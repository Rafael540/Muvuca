import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { AppShell } from "./AppShell";

const tags = [
  { id: "1", name: "Design" },
  { id: "2", name: "Pesquisa" },
  { id: "3", name: "Leitura" },
];

const meta = {
  title: "Layout/AppShell",
  component: AppShell,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    nextjs: { appDirectory: true, navigation: { pathname: "/", query: {} } },
  },
  args: {
    userEmail: "rafael@muvuca.app",
    initialTheme: "light",
    tags,
    signOutAction: async () => {},
    children: (
      <div className="space-y-6">
        <div className="space-y-1">
          <p className="type-pixel-label text-[var(--muted)]">Biblioteca</p>
          <h1 className="type-display">Seus itens salvos</h1>
          <p className="text-sm text-[var(--muted)]">Exemplo de conteúdo dentro do AppShell.</p>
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
    ),
  },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Dark: Story = {
  args: { initialTheme: "dark" },
  globals: { theme: "dark" },
};
