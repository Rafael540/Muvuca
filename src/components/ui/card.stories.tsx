import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Badge } from "./badge";
import { Button } from "./button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

const meta = {
  title: "UI/Card",
  component: Card,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Basico: Story = {
  render: () => (
    <Card className="w-[22rem]">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Badge variant="outline">Link</Badge>
          <span className="type-meta text-[var(--muted)]">github.com</span>
        </div>
        <CardTitle>Referência de acessibilidade</CardTitle>
        <CardDescription>Guia prático para revisar foco, contraste e semântica.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          <Badge>#a11y</Badge>
          <Badge>#design</Badge>
        </div>
      </CardContent>
      <CardFooter>
        <Button variant="secondary" size="sm">Abrir</Button>
      </CardFooter>
    </Card>
  ),
};
