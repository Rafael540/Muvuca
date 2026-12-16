import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Field } from "./field";
import { Textarea } from "./textarea";

const meta = {
  title: "UI/Textarea",
  component: Textarea,
  tags: ["autodocs"],
  args: {
    placeholder: "Cole seu prompt aqui...",
    rows: 5,
  },
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ComErro: Story = {
  render: () => (
    <div className="w-[28rem]">
      <Field label="Conteúdo do prompt" htmlFor="prompt-demo" error="O prompt precisa de conteúdo." required>
        <Textarea id="prompt-demo" rows={6} />
      </Field>
    </div>
  ),
};
