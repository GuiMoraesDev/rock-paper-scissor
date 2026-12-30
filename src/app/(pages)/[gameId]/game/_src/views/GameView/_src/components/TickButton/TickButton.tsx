import type { ComponentProps } from "react";
import { useStageLayout } from "@/components/atoms/Stage";

type Props = Omit<ComponentProps<"button">, "children">;

export const TickButton = (props: Props) => {
  const layout = useStageLayout();
  if (!layout) return null;

  return (
    <button
      type="button"
      aria-label="Poke Tick"
      data-testid="tick-button"
      data-sound="poke"
      className="absolute h-[6.5rem] w-20 -translate-x-1/2 -translate-y-full"
      style={{
        left: `${layout.tick.x / 8}rem`,
        top: `${layout.tick.y / 8}rem`,
      }}
      {...props}
    />
  );
};
