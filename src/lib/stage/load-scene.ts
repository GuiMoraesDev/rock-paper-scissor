import type { ArtStyle } from "@/constants/art-styles.constants";
import { buildSpriteSheet } from "./build-sprite-sheet";
import type { SceneImages, StageScene } from "./stage.types";

const loadingImages = new Map<string, Promise<HTMLImageElement>>();
const loadedScenes = new Map<string, SceneImages>();
const loadingSheets = new Map<
  ArtStyle["id"],
  ReturnType<typeof buildSpriteSheet>
>();

type LoadImageParams = { name: string; style?: ArtStyle["id"] };

const loadImage = ({ name, style = "classic" }: LoadImageParams) => {
  const path = `/art/${style}/${name}.png`;
  const cached = loadingImages.get(path);
  if (cached) return cached;

  const image = new Image();
  image.src = path;
  const loading = image.decode().then(() => image);
  loading.catch(() => loadingImages.delete(path));
  loadingImages.set(path, loading);

  return loading;
};

type LoadSheetParams = { style: ArtStyle["id"] };

const loadSheet = ({ style }: LoadSheetParams) => {
  const cached = loadingSheets.get(style);
  if (cached) return cached;

  const loading = Promise.all([
    loadImage({ name: "sprites" }),
    loadImage({ name: "sprites", style }),
  ]).then(([classic, styled]) => buildSpriteSheet({ classic, styled, style }));
  loading.catch(() => loadingSheets.delete(style));
  loadingSheets.set(style, loading);

  return loading;
};

type LoadSceneParams = {
  scene: StageScene;
  isWide: boolean;
  artStyle: ArtStyle;
};

const getSceneKey = ({ scene, isWide, artStyle }: LoadSceneParams) =>
  `${artStyle.id}-${scene}-${isWide}`;

export const getLoadedScene = (params: LoadSceneParams) =>
  loadedScenes.get(getSceneKey(params)) ?? null;

export const loadScene = async (params: LoadSceneParams) => {
  const { scene, isWide, artStyle } = params;
  const time = isWide && scene === "home" ? "dusk" : scene;
  const prefix = isWide ? "wide-" : "";
  const [sky, cloud, land, frame, weave, sheet] = await Promise.all([
    loadImage({ name: `${prefix}sky-${time}` }),
    loadImage({ name: `${prefix}cloud-${time}` }),
    loadImage({ name: `${prefix}land-${time}`, style: artStyle.id }),
    loadImage({ name: "frame" }),
    loadImage({ name: "weave" }),
    loadSheet({ style: artStyle.id }),
  ]);
  const images: SceneImages = {
    sky,
    cloud,
    land,
    frame,
    weave,
    artStyle,
    ...sheet,
  };
  loadedScenes.set(getSceneKey(params), images);

  return images;
};
