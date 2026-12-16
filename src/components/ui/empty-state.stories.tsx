import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { EmptyState } from "./EmptyState";

const meta = {
  title: "UI/EmptyState",
  component: EmptyState,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    title: "Sua biblioteca está vazia",
    description: "Salve um link ou prompt para começar a organizar sua memória digital.",
    actionLabel: "Adicionar item",
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { onAction: () => {} },
};

export const SemAcao: Story = {
  args: {
    title: "Nenhum resultado",
    description: "Tente outra busca ou remova filtros para ver mais itens.",
    actionLabel: undefined,
    onAction: undefined,
  },
};
