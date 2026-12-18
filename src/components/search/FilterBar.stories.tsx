import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { SearchTag } from "@/features/search/schemas";

import { FilterBar } from "./FilterBar";

const tags: SearchTag[] = [
  { id: "11111111-1111-4111-8111-111111111111", name: "Design" },
  { id: "22222222-2222-4222-8222-222222222222", name: "Dev" },
];

const [designTag] = tags;

const meta = {
  component: FilterBar,
  args: {
    tags,
    kind: undefined,
    favorite: false,
    archived: false,
    tagId: undefined,
    tagExact: false,
    disabled: false,
    onKindChange: fn(),
    onFavoriteChange: fn(),
    onArchivedChange: fn(),
    onTagIdChange: fn(),
    onTagExactChange: fn(),
  },
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.selectOptions(canvas.getByLabelText("Tipo"), "link");
    await expect(args.onKindChange).toHaveBeenCalledWith("link");

    await userEvent.click(canvas.getByLabelText("Favoritos"));
    await expect(args.onFavoriteChange).toHaveBeenCalledWith(true);
  },
};

export const ComTagSelecionada: Story = {
  args: {
    tagId: designTag!.id,
    tagExact: true,
    kind: "link",
  },
};

export const Desabilitado: Story = {
  args: {
    disabled: true,
    tagId: designTag!.id,
  },
};
