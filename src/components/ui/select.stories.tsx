import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Field } from "./field";
import { Select } from "./select";

const meta = {
  title: "UI/Select",
  component: Select,
  tags: ["autodocs"],
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="w-72">
      <Field label="Ordenar por" htmlFor="sort-demo">
        <Select id="sort-demo" defaultValue="updated">
          <option value="updated">Atualização recente</option>
          <option value="created">Criação recente</option>
          <option value="title">Título</option>
        </Select>
      </Field>
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="w-72">
      <Select disabled defaultValue="updated" aria-label="Ordenar por">
        <option value="updated">Atualização recente</option>
      </Select>
    </div>
  ),
};
