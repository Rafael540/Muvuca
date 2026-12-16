import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Container } from "./container";

const meta = {
  title: "UI/Container",
  component: Container,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Container>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="bg-[var(--background)] py-6">
      <Container>
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
          Conteúdo alinhado ao container máximo de 1440px.
        </div>
      </Container>
    </div>
  ),
};
