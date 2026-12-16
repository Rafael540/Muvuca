import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Badge } from "./badge";

const meta = {
  title: "UI/Badge",
  component: Badge,
  tags: ["autodocs"],
  args: {
    children: "Link",
    variant: "default",
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Accent: Story = { args: { variant: "accent", children: "Novo" } };
export const Outline: Story = { args: { variant: "outline", children: "Prompt" } };
export const Danger: Story = { args: { variant: "danger", children: "Erro" } };

export const Lista: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge>Link</Badge>
      <Badge variant="outline">Prompt</Badge>
      <Badge variant="accent">Ação</Badge>
      <Badge variant="danger">Arquivado</Badge>
    </div>
  ),
};
