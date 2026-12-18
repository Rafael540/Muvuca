import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import type { ImportFolder, ImportLink } from "@/features/import/schemas";

import { ImportPreviewTree } from "./ImportPreviewTree";

const folders: ImportFolder[] = [
  { key: "f1", name: "Trabalho", parentKey: null, depth: 0 },
  { key: "f2", name: "Design", parentKey: "f1", depth: 1 },
];

const links: ImportLink[] = [
  {
    url: "https://example.com",
    normalizedUrl: "https://example.com/",
    title: "Example",
    folderKey: "f2",
    domain: "example.com",
  },
  {
    url: "https://muvuca.local",
    normalizedUrl: "https://muvuca.local/",
    title: "Muvuca",
    folderKey: null,
    domain: "muvuca.local",
  },
];

const meta = {
  component: ImportPreviewTree,
  args: {
    folders,
    links,
  },
} satisfies Meta<typeof ImportPreviewTree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Vazio: Story = {
  args: {
    folders: [],
    links: [],
  },
};
