"use client";

import clsx from "clsx";
import {
  type ComponentProps,
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { arrangeStage, type StageLayout } from "@/lib/stage/arrange-stage";
import { getLoadedScene, loadScene } from "@/lib/stage/load-scene";
import { paintBackdrop } from "@/lib/stage/paint-backdrop";
import type { Painter, SceneImages, StageScene } from "@/lib/stage/stage.types";
import { useArtStyle } from "./useArtStyle";

const STEP_MS = 1000 / 12;
const ART_PIXELS_PER_REM = 8;

const StageLayoutContext = createContext<StageLayout | null>(null);

export const useStageLayout = () => useContext(StageLayoutContext);

type Props = ComponentProps<"main"> & {
  scene: StageScene;
  paint: (painter: Painter) => void;
};

export const Stage = ({
  scene,
  paint,
  className,
  children,
  ...props
}: Props) => {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [layout, setLayout] = useState<StageLayout | null>(null);
  const [images, setImages] = useState<SceneImages | null>(null);
  const artStyle = useArtStyle();
  const isWide = layout?.isWide;

  useLayoutEffect(() => {
    const measureStage = () => {
      if (!stageRef.current) return;

      const { width, height } = stageRef.current.getBoundingClientRect();
      const rem = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      const artPixel = rem / ART_PIXELS_PER_REM;

      setLayout(
        arrangeStage({
          isWide: getComputedStyle(stageRef.current).maxWidth === "100%",
          width: Math.ceil(width / artPixel - 0.01),
          height: Math.ceil(height / artPixel - 0.01),
        }),
      );
    };

    measureStage();
    window.addEventListener("resize", measureStage);
    return () => window.removeEventListener("resize", measureStage);
  }, []);

  useLayoutEffect(() => {
    if (isWide === undefined) return;

    const loadedScene = getLoadedScene({ scene, isWide, artStyle });
    if (loadedScene) return setImages(loadedScene);

    let isCurrent = true;
    loadScene({ scene, isWide, artStyle }).then(
      (loaded) => isCurrent && setImages(loaded),
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [scene, isWide, artStyle]);

  useLayoutEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context || !layout || !images) return;

    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paintStep = (now: number) => {
      const step = isStill ? 0 : Math.floor(now / STEP_MS);
      const painter = { context, images, layout, step, now, isStill };
      context.imageSmoothingEnabled = false;
      paintBackdrop({ painter, scene });
      paint(painter);
    };

    const startedAt = performance.now();
    paintStep(startedAt);
    if (isStill) return;

    let lastStep = Math.floor(startedAt / STEP_MS);
    let frame = requestAnimationFrame(function loop(now) {
      const step = Math.floor(now / STEP_MS);
      if (step !== lastStep) paintStep(now);
      lastStep = step;
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [layout, images, scene, paint]);

  return (
    <main
      ref={stageRef}
      className={clsx(
        "relative mx-auto min-h-[max(100svh,42rem)] w-[24.375rem] max-w-none overflow-hidden",
        "wide:min-h-svh wide:w-full wide:max-w-full",
        className,
      )}
      {...props}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        width={layout?.width}
        height={layout?.height}
        className="absolute left-0 top-0 [image-rendering:pixelated]"
        style={
          layout
            ? {
                width: `${layout.width / ART_PIXELS_PER_REM}rem`,
                height: `${layout.height / ART_PIXELS_PER_REM}rem`,
              }
            : undefined
        }
      />
      <StageLayoutContext.Provider value={layout}>
        {children}
      </StageLayoutContext.Provider>
    </main>
  );
};
