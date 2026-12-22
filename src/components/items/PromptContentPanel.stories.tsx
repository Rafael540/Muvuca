import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { PromptContentPanel } from "./PromptContentPanel";

const meta = {
  component: PromptContentPanel,
  args: {
    content: "Resuma o texto abaixo em tópicos claros.",
    loading: false,
    error: false,
    onRetry: fn(),
    onCopy: fn(async () => {}),
  },
} satisfies Meta<typeof PromptContentPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Completo: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByLabelText("Texto completo do prompt")).toHaveTextContent(
      "Resuma o texto abaixo em tópicos claros.",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Copiar prompt" }));
    await expect(args.onCopy).toHaveBeenCalledWith("Resuma o texto abaixo em tópicos claros.");
    await expect(canvas.getByRole("status")).toHaveTextContent("Prompt copiado.");
  },
};

export const Carregando: Story = {
  args: { content: null, loading: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("Carregando conteúdo completo");
    await expect(canvas.getByRole("button", { name: "Copiar prompt" })).toBeDisabled();
  },
};

export const FalhaAoCarregar: Story = {
  args: { content: null, loading: false, error: true },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("Não foi possível carregar");
    await userEvent.click(canvas.getByRole("button", { name: "Tentar novamente" }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
    await expect(canvas.getByRole("button", { name: "Copiar prompt" })).toBeDisabled();
  },
};

export const PromptLongo: Story = {
  args: {
    content: `${Array.from({ length: 120 }, (_, index) => `Etapa ${index + 1}: preservar a estrutura e o contexto.`).join("\n")}\nTrecho literal: <img src=x onerror=alert(1)>`,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Texto completo do prompt")).toHaveTextContent(
      "Trecho literal: <img src=x onerror=alert(1)>",
    );
    await expect(canvas.queryByRole("img")).not.toBeInTheDocument();
  },
};
