import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ComponentType } from "react";

import type { SearchTag } from "@/features/search/schemas";

import { AppSidebarNav } from "./AppSidebarNav";

const tags: SearchTag[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Referências",
    color: "slate",
    parent_id: null,
    depth: 0,
    exact_count: 1,
    rollup_count: 4,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Design",
    color: "indigo",
    parent_id: "11111111-1111-4111-8111-111111111111",
    depth: 1,
    exact_count: 1,
    rollup_count: 3,
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    name: "Acessibilidade",
    color: "teal",
    parent_id: "22222222-2222-4222-8222-222222222222",
    depth: 2,
    exact_count: 1,
    rollup_count: 2,
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    name: "Checklists",
    color: "amber",
    parent_id: "33333333-3333-4333-8333-333333333333",
    depth: 3,
    exact_count: 1,
    rollup_count: 1,
  },
  {
    id: "55555555-5555-4555-8555-555555555555",
    name: "React",
    color: "violet",
    parent_id: null,
    depth: 0,
    exact_count: 2,
    rollup_count: 2,
  },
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
      <div className="w-[280px]">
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
    nextjs: {
      appDirectory: true,
      navigation: { pathname: "/", query: { tag: "33333333-3333-4333-8333-333333333333" } },
    },
  },
};

export const SemTags: Story = { args: { tags: [] } };

export const ComErro: Story = {
  args: {
    tags: [],
    errorMessage: "Não foi possível carregar as tags. Tente novamente.",
  },
};
