import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Label } from "./label";

const meta = {
  component: Label,
  args: {
    children: "Nome da tag",
    htmlFor: "nome",
  },
} satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ComCampo: Story = {
  render: (args) => (
    <div className="space-y-1.5">
      <Label {...args} />
      <input
        id="nome"
        className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] px-3 text-sm"
        defaultValue="Design"
      />
    </div>
  ),
};
