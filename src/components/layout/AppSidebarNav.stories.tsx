import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ComponentType } from "react";

import { AppSidebarNav } from "./AppSidebarNav";

const tags = [
  { id: "1", name: "Design" },
  { id: "2", name: "Pesquisa" },
  { id: "3", name: "React" },
];

const meta = {
  title: "Layout/AppSidebarNav",
  component: AppSidebarNav,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    nextjs: { appDirectory: true, navigation: { pathname: "/", query: {} } },
  },
  args: {
    tags,
  },
  decorators: [
    (Story: ComponentType) => (
      <div className="w-[248px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AppSidebarNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TagAtiva: Story = {
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/", query: { tag: "2" } } },
  },
};

export const SemTags: Story = { args: { tags: [] } };
