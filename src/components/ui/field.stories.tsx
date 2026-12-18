import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { Input } from "./input";
import { Field } from "./field";

const meta = {
  component: Field,
  args: {
    label: "Título",
    htmlFor: "titulo",
    required: true,
    children: <Input id="titulo" defaultValue="Meu link" />,
  },
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Título *")).toHaveValue("Meu link");
  },
};

export const ComDica: Story = {
  args: {
    hint: "Use um nome curto e fácil de reconhecer.",
    children: <Input id="titulo" defaultValue="" placeholder="Ex.: Referências" />,
  },
};

export const ComErro: Story = {
  args: {
    error: "Título obrigatório.",
    children: <Input id="titulo" defaultValue="" aria-invalid={true} />,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("Título obrigatório.");
  },
};
