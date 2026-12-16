import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "./button";

const meta = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
  args: {
    children: "Salvar",
    variant: "default",
    size: "default",
    disabled: false,
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Secondary: Story = { args: { variant: "secondary", children: "Cancelar" } };

export const Outline: Story = { args: { variant: "outline", children: "Editar" } };

export const Ghost: Story = { args: { variant: "ghost", children: "Fechar" } };

export const Destructive: Story = {
  args: { variant: "destructive", children: "Excluir", size: "default" },
  render: (args) => (
    <Button {...args}>
      <Trash2 aria-hidden="true" className="size-4" />
      {args.children}
    </Button>
  ),
};

export const ComIcone: Story = {
  args: { children: "Adicionar" },
  render: (args) => (
    <Button {...args}>
      <Plus aria-hidden="true" className="size-4" />
      {args.children}
    </Button>
  ),
};

export const Disabled: Story = { args: { disabled: true, children: "Salvando..." } };

export const Tamanhos: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm">Pequeno</Button>
      <Button size="default">Padrão</Button>
      <Button size="lg">Grande</Button>
      <Button size="icon" aria-label="Adicionar">
        <Plus aria-hidden="true" className="size-4" />
      </Button>
    </div>
  ),
};
