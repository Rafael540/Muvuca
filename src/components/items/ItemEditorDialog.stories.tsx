import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import type { ItemDetail } from "@/features/items/actions";
import type { SearchTag } from "@/features/search/schemas";

import { ItemEditorDialog } from "./ItemEditorDialog";

const tags: SearchTag[] = [
  { id: "11111111-1111-4111-8111-111111111111", name: "Design" },
  { id: "22222222-2222-4222-8222-222222222222", name: "Dev" },
];
const [designTag] = tags;

const savedLink: ItemDetail = {
  id: "33333333-3333-4333-8333-333333333333",
  kind: "link",
  title: "Link salvo",
  description: "Descrição",
  url: "https://example.com",
  prompt_content: null,
  favorite: false,
  archived_at: null,
  tag_ids: [designTag!.id],
};

const meta = {
  component: ItemEditorDialog,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    open: true,
    mode: "create",
    tags,
    onClose: fn(),
    onSaved: fn(),
  },
} satisfies Meta<typeof ItemEditorDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CriarLink: Story = {
  play: async ({ args }) => {
    const body = within(document.body);
    await expect(body.getByRole("dialog", { name: "Novo item" })).toBeInTheDocument();
    await userEvent.type(body.getByLabelText(/^Título/), "Meu link");
    await userEvent.type(body.getByLabelText(/^URL/), "https://example.com");
    await userEvent.click(body.getByRole("button", { name: "Fechar" }));
    await expect(args.onClose).toHaveBeenCalled();
  },
};

export const CriarPrompt: Story = {
  play: async ({ args }) => {
    const body = within(document.body);
    await userEvent.click(body.getByRole("button", { name: "Prompt" }));
    await expect(body.getByLabelText(/^Conteúdo do prompt/)).toBeInTheDocument();
    await userEvent.click(body.getByRole("button", { name: "Cancelar" }));
    await expect(args.onClose).toHaveBeenCalled();
  },
};

export const AssociarTags: Story = {
  play: async () => {
    const body = within(document.body);
    const design = body.getByRole("checkbox", { name: "Design" });
    const dev = body.getByRole("checkbox", { name: "Dev" });
    await expect(design).not.toBeChecked();
    await userEvent.click(design);
    await userEvent.click(dev);
    await expect(design).toBeChecked();
    await expect(dev).toBeChecked();
  },
};

export const EditarLink: Story = {
  args: {
    mode: "edit",
    item: savedLink,
  },
  play: async () => {
    const body = within(document.body);
    await expect(body.getByRole("dialog", { name: "Editar item" })).toBeInTheDocument();
    await expect(body.getByLabelText(/^Título/)).toHaveValue("Link salvo");
    await expect(body.getByLabelText(/^URL/)).toHaveValue("https://example.com");
    await expect(body.getByRole("checkbox", { name: "Design" })).toBeChecked();
    await expect(body.getByRole("checkbox", { name: "Dev" })).not.toBeChecked();
  },
};

export const EditarPrompt: Story = {
  args: {
    mode: "edit",
    item: {
      ...savedLink,
      kind: "prompt",
      url: null,
      prompt_content: "Escreva um resumo do texto a seguir",
      tag_ids: [],
    },
  },
  play: async () => {
    const body = within(document.body);
    await expect(body.getByLabelText(/^Conteúdo do prompt/))
      .toHaveValue("Escreva um resumo do texto a seguir");
    await expect(body.getByRole("checkbox", { name: "Design" })).not.toBeChecked();
  },
};

export const CriarPromptLongo: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Prompt" }));
    const promptField = canvas.getByLabelText(/^Conteúdo do prompt/);
    const longPrompt = `${"Contexto importante.\n".repeat(400)}Instrução final.`;
    await userEvent.click(promptField);
    await userEvent.paste(longPrompt);
    await expect(promptField).toHaveValue(longPrompt);
    await expect(canvas.getByText(`${longPrompt.length.toLocaleString("pt-BR")} / 50.000 caracteres`)).toBeInTheDocument();
  },
};

export const ErroValidacao: Story = {
  play: async () => {
    const body = within(document.body);
    await userEvent.click(body.getByRole("button", { name: "Salvar" }));
    await expect(body.getByText("Revise os campos e tente novamente.")).toBeInTheDocument();
    await expect(body.getByLabelText(/^Título/)).toHaveAttribute("aria-invalid", "true");
  },
};

export const Fechado: Story = {
  args: {
    open: false,
  },
};
