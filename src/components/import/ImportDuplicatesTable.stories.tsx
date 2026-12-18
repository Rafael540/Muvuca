import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { ImportDuplicate } from "@/features/import/schemas";

import { ImportDuplicatesTable } from "./ImportDuplicatesTable";

const duplicates: ImportDuplicate[] = [
  {
    url: "https://example.com",
    normalizedUrl: "https://example.com/",
    title: "Example",
    occurrenceCount: 2,
    existingItemId: "item-1",
    existingItemTitle: "Example existente",
    duplicateOccurrences: 1,
  },
  {
    url: "https://dup.com",
    normalizedUrl: "https://dup.com/",
    title: "Duplicado no arquivo",
    occurrenceCount: 2,
    existingItemId: null,
    existingItemTitle: null,
    duplicateOccurrences: 1,
  },
];

const meta = {
  component: ImportDuplicatesTable,
  args: {
    duplicates,
    decisions: {
      "https://example.com/": "skip",
      "https://dup.com/": "skip",
    },
    onDecisionChange: fn(),
  },
} satisfies Meta<typeof ImportDuplicatesTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const radios = canvas.getAllByRole("radio", { name: /Associar novas tags/i });
    await userEvent.click(radios[0]!);
    await expect(args.onDecisionChange).toHaveBeenCalledWith(
      "https://example.com/",
      "associate",
    );
  },
};

export const SemDuplicatas: Story = {
  args: {
    duplicates: [],
    decisions: {},
  },
};
