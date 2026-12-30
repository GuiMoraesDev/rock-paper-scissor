"use client";

import clsx from "clsx";
import {
  type ComponentProps,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { arrangeStage, type StageLayout } from "@/lib/stage/arrange-stage";
import { loadScene } from "@/lib/stage/load-scene";
import { paintBackdrop } from "@/lib/stage/paint-backdrop";
import type { Painter, SceneImages, StageScene } from "@/lib/stage/stage.types";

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
  const isWide = layout?.isWide;

  useEffect(() => {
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

  useEffect(() => {
    if (isWide === undefined) return;

    let isCurrent = true;
    loadScene({ scene, isWide }).then(
      (loaded) => isCurrent && setImages(loaded),
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [scene, isWide]);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context || !layout || !images) return;

    const paintStep = (step: number) => {
      const painter = { context, images, layout, step };
      context.imageSmoothingEnabled = false;
      paintBackdrop({ painter, scene });
      paint(painter);
    };

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paintStep(0);
      return;
    }

    let lastStep = -1;
    let frame = requestAnimationFrame(function loop(now) {
      const step = Math.floor(now / STEP_MS);
      if (step !== lastStep) paintStep(step);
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
