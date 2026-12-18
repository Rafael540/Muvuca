import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { SearchItem } from "@/features/search/schemas";

import { LibraryCard } from "./LibraryCard";

const baseItem: SearchItem = {
  id: "11111111-1111-4111-8111-111111111111",
  kind: "link",
  title: "Guia de acessibilidade para interfaces web",
  description: "Checklist prático para revisar semântica, foco e contraste.",
  url: "https://example.com/a11y",
  domain: "example.com",
  favorite: false,
  archived_at: null,
  created_at: "2026-01-01T10:00:00Z",
  updated_at: "2026-01-01T10:00:00Z",
  prompt_preview: "",
  tags: [
    { id: "t1", name: "a11y" },
    { id: "t2", name: "frontend" },
  ],
};

const meta = {
  component: LibraryCard,
  args: {
    item: baseItem,
    active: false,
    selected: false,
    onSelect: fn(),
    onHover: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LibraryCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Link: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const option = canvas.getByRole("option", { name: /Guia de acessibilidade/i });
    await userEvent.click(option);
    await expect(args.onSelect).toHaveBeenCalledOnce();
  },
};

export const Prompt: Story = {
  args: {
    item: {
      ...baseItem,
      id: "22222222-2222-4222-8222-222222222222",
      kind: "prompt",
      title: "Resumo de reunião",
      description: "Prompt para resumir decisões e próximos passos.",
      url: null,
      domain: null,
      prompt_preview: "Resuma a reunião abaixo em bullets: decisões, responsáveis, prazos...",
      tags: [{ id: "t3", name: "trabalho" }],
    },
  },
};

export const FavoritoArquivado: Story = {
  args: {
    item: {
      ...baseItem,
      favorite: true,
      archived_at: "2026-02-01T10:00:00Z",
    },
  },
};

export const Selecionado: Story = {
  args: {
    selected: true,
  },
};
