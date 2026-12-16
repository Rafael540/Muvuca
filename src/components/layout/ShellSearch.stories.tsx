import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ComponentType } from "react";

import { ShellSearch } from "./ShellSearch";

const meta = {
  title: "Layout/ShellSearch",
  component: ShellSearch,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    nextjs: { appDirectory: true, navigation: { pathname: "/", query: { q: "design" } } },
  },
  args: {
    ariaLabel: "Buscar no Muvuca",
  },
  decorators: [
    (Story: ComponentType) => (
      <div className="w-[min(92vw,28rem)]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ShellSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Vazio: Story = {
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/", query: {} } },
  },
};
