import { StageWindow } from "../../../_src/components/StageWindow";
import { TickStage } from "../../../_src/components/TickStage";

export const GameLoadingScreen = () => (
  <TickStage line="One second.">
    <StageWindow role="status">Connecting to game...</StageWindow>
  </TickStage>
);
