import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Field } from "./field";
import { Input } from "./input";

const meta = {
  title: "UI/Input",
  component: Input,
  tags: ["autodocs"],
  args: {
    placeholder: "https://exemplo.com",
    disabled: false,
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ComLabelEDica: Story = {
  render: () => (
    <div className="w-80">
      <Field label="URL" htmlFor="url-demo" hint="Use http:// ou https://" required>
        <Input id="url-demo" name="url" placeholder="https://..." />
      </Field>
    </div>
  ),
};

export const ComErro: Story = {
  render: () => (
    <div className="w-80">
      <Field label="Título" htmlFor="title-demo" error="Informe um título." required>
        <Input id="title-demo" name="title" defaultValue="" />
      </Field>
    </div>
  ),
};

export const Disabled: Story = { args: { disabled: true, value: "Somente leitura" } };
