import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { MoreHorizontal } from "lucide-react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";

function MenuDemo() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Ações do item"
        className="inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
      >
        <MoreHorizontal aria-hidden="true" className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={() => {}}>Editar</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => {}}>Favoritar</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => {}}>Arquivar</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const meta = {
  title: "UI/DropdownMenu",
  component: MenuDemo,
  tags: ["autodocs"],
} satisfies Meta<typeof MenuDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Ações do item" }));
    const body = within(document.body);
    await expect(body.getByRole("menu")).toBeInTheDocument();
    await userEvent.click(body.getByRole("menuitem", { name: "Editar" }));
  },
};
