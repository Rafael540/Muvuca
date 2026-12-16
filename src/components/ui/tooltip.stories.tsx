import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { Button } from "./button";
import { Tooltip } from "./tooltip";

function TooltipDemo() {
  return (
    <Tooltip content="Copiar prompt">
      <Button variant="outline">Copiar</Button>
    </Tooltip>
  );
}

const meta = {
  title: "UI/Tooltip",
  component: TooltipDemo,
  tags: ["autodocs"],
} satisfies Meta<typeof TooltipDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByRole("button", { name: "Copiar" }));
    const body = within(document.body);
    await expect(body.getByRole("tooltip")).toBeInTheDocument();
  },
};
