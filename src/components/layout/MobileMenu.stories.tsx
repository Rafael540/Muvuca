import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ComponentType } from "react";

import { MobileMenu } from "./MobileMenu";

const tags = [
  { id: "1", name: "Design" },
  { id: "2", name: "Pesquisa" },
];

const meta = {
  title: "Layout/MobileMenu",
  component: MobileMenu,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    nextjs: { appDirectory: true, navigation: { pathname: "/", query: {} } },
  },
  args: { tags },
  decorators: [
    (Story: ComponentType) => (
      <div className="min-h-96 w-[20rem]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MobileMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
