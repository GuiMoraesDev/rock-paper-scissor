import type { SceneImages, StageScene } from "./stage.types";

const ART_PATH = "/art/classic";
const imageCache = new Map<string, Promise<HTMLImageElement>>();

type LoadImageParams = { name: string };

const loadImage = ({ name }: LoadImageParams) => {
  const cached = imageCache.get(name);
  if (cached) return cached;

  const image = new Image();
  image.src = `${ART_PATH}/${name}.png`;
  const loading = image.decode().then(() => image);
  loading.catch(() => imageCache.delete(name));
  imageCache.set(name, loading);

  return loading;
};

type LoadSceneParams = { scene: StageScene; isWide: boolean };

export const loadScene = async ({
  scene,
  isWide,
}: LoadSceneParams): Promise<SceneImages> => {
  const time = isWide && scene === "home" ? "dusk" : scene;
  const prefix = isWide ? "wide-" : "";
  const [sky, cloud, land, sprites] = await Promise.all([
    loadImage({ name: `${prefix}sky-${time}` }),
    loadImage({ name: `${prefix}cloud-${time}` }),
    loadImage({ name: `${prefix}land-${time}` }),
    loadImage({ name: "sprites" }),
  ]);

  return { sky, cloud, land, sprites };
};
