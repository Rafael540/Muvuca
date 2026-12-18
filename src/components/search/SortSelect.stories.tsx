import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { SortSelect } from "./SortSelect";

const meta = {
  component: SortSelect,
  args: {
    value: "recent",
    disabled: false,
    onChange: fn(),
  },
} satisfies Meta<typeof SortSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.selectOptions(canvas.getByLabelText("Ordenar por"), "title");
    await expect(args.onChange).toHaveBeenCalledWith("title");
  },
};

export const Atualizados: Story = {
  args: {
    value: "updated",
  },
};

export const Desabilitado: Story = {
  args: {
    disabled: true,
  },
};
