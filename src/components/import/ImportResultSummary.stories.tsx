import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import type { ImportResult } from "@/features/import/schemas";

import { ImportResultSummary } from "./ImportResultSummary";

const result: ImportResult = {
  sessionId: "11111111-1111-4111-8111-111111111111",
  imported: 12,
  skipped: 3,
  associated: 2,
  rejected: 1,
  tagsCreated: 4,
};

const meta = {
  component: ImportResultSummary,
  args: {
    result,
  },
} satisfies Meta<typeof ImportResultSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Vazio: Story = {
  args: {
    result: {
      sessionId: "11111111-1111-4111-8111-111111111111",
      imported: 0,
      skipped: 0,
      associated: 0,
      rejected: 0,
      tagsCreated: 0,
    },
  },
};
