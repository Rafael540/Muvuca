import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { ImportDropzone } from "./ImportDropzone";

const meta = {
  component: ImportDropzone,
  args: {
    busy: false,
    onFileSelected: fn(),
  },
} satisfies Meta<typeof ImportDropzone>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByLabelText("Arquivo de favoritos HTML"),
    ).toBeInTheDocument();
  },
};

export const Ocupado: Story = {
  args: {
    busy: true,
  },
};
