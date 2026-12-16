import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Alert } from "./alert";

const meta = {
  title: "UI/Alert",
  component: Alert,
  tags: ["autodocs"],
  args: {
    title: "Importação concluída",
    children: "12 links foram adicionados à sua biblioteca.",
    variant: "default",
  },
  parameters: { layout: "padded" },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Success: Story = {
  args: {
    variant: "success",
    title: "Prompt copiado",
    children: "O conteúdo foi copiado para a área de transferência.",
  },
};

export const Error: Story = {
  args: {
    variant: "error",
    title: "Não foi possível salvar",
    children: "Verifique os campos e tente novamente.",
  },
};
