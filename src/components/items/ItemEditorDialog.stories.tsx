import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { SearchTag } from "@/features/search/schemas";

import { ItemEditorDialog } from "./ItemEditorDialog";

const tags: SearchTag[] = [
  { id: "11111111-1111-4111-8111-111111111111", name: "Design" },
  { id: "22222222-2222-4222-8222-222222222222", name: "Dev" },
];
const [designTag] = tags;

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
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("dialog", { name: "Novo item" })).toBeInTheDocument();
    await userEvent.type(canvas.getByLabelText("Título *"), "Meu link");
    await userEvent.type(canvas.getByLabelText("URL *"), "https://example.com");
    await userEvent.click(canvas.getByRole("button", { name: "Fechar" }));
    await expect(args.onClose).toHaveBeenCalled();
  },
};

export const CriarPrompt: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Prompt" }));
    await expect(canvas.getByLabelText("Conteúdo do prompt *")).toBeInTheDocument();
  },
};

export const EditarLink: Story = {
  args: {
    mode: "edit",
    item: {
      id: "33333333-3333-4333-8333-333333333333",
      kind: "link",
      title: "Link salvo",
      description: "Descrição",
      url: "https://example.com",
      prompt_content: null,
      favorite: false,
      archived_at: null,
      tag_ids: [designTag!.id],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("dialog", { name: "Editar item" })).toBeInTheDocument();
    await expect(canvas.getByLabelText("Título *")).toHaveValue("Link salvo");
    await expect(canvas.getByLabelText("URL *")).toHaveValue("https://example.com");
  },
};

export const Fechado: Story = {
  args: {
    open: false,
  },
};
