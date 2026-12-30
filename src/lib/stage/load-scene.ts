import { labelCards } from "./label-cards";
import type { SceneImages, StageScene } from "./stage.types";

const ART_PATH = "/art/classic";
const loadingImages = new Map<string, Promise<HTMLImageElement>>();
const loadedScenes = new Map<string, SceneImages>();
let labelledSprites: Promise<HTMLCanvasElement> | null = null;

type LoadImageParams = { name: string };

const loadImage = ({ name }: LoadImageParams) => {
  const cached = loadingImages.get(name);
  if (cached) return cached;

  const image = new Image();
  image.src = `${ART_PATH}/${name}.png`;
  const loading = image.decode().then(() => image);
  loading.catch(() => loadingImages.delete(name));
  loadingImages.set(name, loading);

  return loading;
};

const loadSprites = () => {
  labelledSprites ??= loadImage({ name: "sprites" }).then((sheet) =>
    labelCards({ sheet }),
  );
  labelledSprites.catch(() => {
    labelledSprites = null;
  });

  return labelledSprites;
};

type LoadSceneParams = { scene: StageScene; isWide: boolean };

const getSceneKey = ({ scene, isWide }: LoadSceneParams) =>
  `${scene}-${isWide}`;

export const getLoadedScene = (params: LoadSceneParams) =>
  loadedScenes.get(getSceneKey(params)) ?? null;

export const loadScene = async ({ scene, isWide }: LoadSceneParams) => {
  const time = isWide && scene === "home" ? "dusk" : scene;
  const prefix = isWide ? "wide-" : "";
  const [sky, cloud, land, frame, weave, sprites] = await Promise.all([
    loadImage({ name: `${prefix}sky-${time}` }),
    loadImage({ name: `${prefix}cloud-${time}` }),
    loadImage({ name: `${prefix}land-${time}` }),
    loadImage({ name: "frame" }),
    loadImage({ name: "weave" }),
    loadSprites(),
  ]);
  const images: SceneImages = { sky, cloud, land, frame, weave, sprites };
  loadedScenes.set(getSceneKey({ scene, isWide }), images);

  return images;
};
