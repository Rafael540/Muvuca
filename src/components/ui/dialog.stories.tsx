import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { useState } from "react";

import { Button } from "./button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";

function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Abrir diálogo</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle>Editar item</DialogTitle>
            <DialogDescription>Faça mudanças e salve quando terminar.</DialogDescription>
          </DialogHeader>
          <p className="mt-4 text-sm text-[var(--muted)]">
            Conteúdo do diálogo com foco preso e fechamento por Escape.
          </p>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={() => setOpen(false)}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const meta = {
  title: "UI/Dialog",
  component: DialogDemo,
  tags: ["autodocs"],
} satisfies Meta<typeof DialogDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Abrir diálogo" }));
    const body = within(document.body);
    await expect(body.getByRole("dialog", { name: "Editar item" })).toBeInTheDocument();
    await userEvent.click(body.getByRole("button", { name: "Cancelar" }));
  },
};
