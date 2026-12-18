import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { ImportStepper } from "./ImportStepper";

const meta = {
  component: ImportStepper,
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof ImportStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Selecionar arquivo" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByLabelText("Arquivo de favoritos HTML"),
    ).toBeInTheDocument();
  },
};
