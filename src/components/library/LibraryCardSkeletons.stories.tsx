import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LibraryCardSkeletons } from "./LibraryCardSkeletons";

const meta = {
  component: LibraryCardSkeletons,
} satisfies Meta<typeof LibraryCardSkeletons>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
