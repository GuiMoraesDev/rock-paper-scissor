import crypto from "node:crypto";
import type { Game, PlayerMeta, Token } from "@/@types/game.types";
import { getRedisClient } from "../redis/client";
import { MAX_GAME_LIFETIME_SECONDS } from "../redis/game-ttl";
import { buildGameKeys, buildTokenKey } from "../redis/keys";
import {
  deserializePlayerMeta,
  serializePlayerMeta,
} from "../redis/player-meta.serializer";
import { getGameById } from "./game.service";

const readServerSecret = (): Buffer => {
  const secret = process.env.PLAYER_TOKEN_SECRET;

  if (!secret) {
    throw new Error("PLAYER_TOKEN_SECRET env var is not set");
  }

  if (!/^[0-9a-f]{64}$/i.test(secret)) {
    throw new Error(
      "PLAYER_TOKEN_SECRET must be a 64-character hex string (run: openssl rand -hex 32)",
    );
  }

  return Buffer.from(secret, "hex");
};

const SERVER_SECRET = readServerSecret();

type TokenPayload = {
  gameId: string;
  playerIndex: number;
  nonce: string;
};

const encodePayload = (payload: TokenPayload): string => {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
};

const sign = (data: string): string => {
  return crypto
    .createHmac("sha256", SERVER_SECRET)
    .update(data)
    .digest("base64url");
};

type PlayerSlotParams = { gameId: Game["id"]; playerIndex: number };

export const createPlayerToken = ({
  gameId,
  playerIndex,
}: PlayerSlotParams): string => {
  const payload: TokenPayload = {
    gameId,
    playerIndex,
    nonce: crypto.randomUUID(),
  };

  const encoded = encodePayload(payload);
  const signature = sign(encoded);

  return `${encoded}.${signature}`;
};

const decodePayload = (encoded: string): TokenPayload | null => {
  try {
    const json = Buffer.from(encoded, "base64url").toString("utf-8");
    return JSON.parse(json) as TokenPayload;
  } catch {
    return null;
  }
};

type VerifiedToken = { payload: TokenPayload; meta: PlayerMeta };

type TokenParams = { token: Token };

const hasValidSignature = ({ token }: TokenParams): boolean => {
  const dotIndex = token.indexOf(".");
  if (dotIndex === -1) return false;

  const provided = Buffer.from(token.substring(dotIndex + 1), "base64url");
  const expected = Buffer.from(sign(token.substring(0, dotIndex)), "base64url");

  return (
    provided.length === expected.length &&
    crypto.timingSafeEqual(provided, expected)
  );
};

const verifyToken = async ({
  token,
}: TokenParams): Promise<VerifiedToken | null> => {
  if (!hasValidSignature({ token })) return null;

  const payload = decodePayload(token.substring(0, token.indexOf(".")));
  if (!payload) return null;

  const meta = await getPlayerMeta({ token });
  if (!meta) return null;

  if (
    meta.gameId !== payload.gameId ||
    meta.playerIndex !== payload.playerIndex
  ) {
    return null;
  }

  return { payload, meta };
};

type AuthResult =
  | { success: true; meta: PlayerMeta; token: string }
  | { success: false; response: Response };

type AuthenticatePlayerParams = {
  request: Request;
  gameId: string;
  allowedRoles: PlayerMeta["role"][];
};

export const authenticatePlayer = async ({
  request,
  gameId,
  allowedRoles,
}: AuthenticatePlayerParams): Promise<AuthResult> => {
  const token = request.headers.get("X-Player-Token");
  if (!token) {
    return {
      success: false,
      response: Response.json(
        { error: "Missing player token" },
        { status: 401 },
      ),
    };
  }

  const verified = await verifyToken({ token });
  if (!verified) {
    return {
      success: false,
      response: Response.json(
        { error: "Invalid or expired token" },
        { status: 401 },
      ),
    };
  }

  const { meta } = verified;

  if (meta.gameId !== gameId) {
    return {
      success: false,
      response: Response.json(
        { error: "Token does not match this game" },
        { status: 403 },
      ),
    };
  }

  if (!(await getGameById({ id: gameId }))) {
    return {
      success: false,
      response: Response.json({ error: "Game not found" }, { status: 404 }),
    };
  }

  if (!allowedRoles.includes(meta.role)) {
    return {
      success: false,
      response: Response.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      ),
    };
  }

  return { success: true, meta, token };
};

type AuthenticateSSEParams = { request: Request; gameId: string };

export const authenticateSSE = async ({
  request,
  gameId,
}: AuthenticateSSEParams): Promise<AuthResult> => {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token) {
    return {
      success: false,
      response: Response.json(
        { error: "Missing player token" },
        { status: 401 },
      ),
    };
  }

  const verified = await verifyToken({ token });
  if (!verified) {
    return {
      success: false,
      response: Response.json(
        { error: "Invalid or expired token" },
        { status: 401 },
      ),
    };
  }

  const { meta } = verified;

  if (meta.gameId !== gameId) {
    return {
      success: false,
      response: Response.json(
        { error: "Token does not match this game" },
        { status: 403 },
      ),
    };
  }

  if (!(await getGameById({ id: gameId }))) {
    return {
      success: false,
      response: Response.json({ error: "Game not found" }, { status: 404 }),
    };
  }

  return { success: true, meta, token };
};

export const getPlayerMeta = async ({
  token,
}: TokenParams): Promise<PlayerMeta | undefined> => {
  const hash = await getRedisClient().hgetall(buildTokenKey({ token }));

  return deserializePlayerMeta(hash) ?? undefined;
};

type SetPlayerTokenParams = { token: Token; meta: PlayerMeta };

export const setPlayerToken = async ({
  token,
  meta,
}: SetPlayerTokenParams): Promise<void> => {
  const tokenKey = buildTokenKey({ token });
  const { tokens } = buildGameKeys({ gameId: meta.gameId });

  await getRedisClient()
    .multi()
    .hset(tokenKey, serializePlayerMeta({ meta }))
    .expire(tokenKey, MAX_GAME_LIFETIME_SECONDS)
    .sadd(tokens, token)
    .expire(tokens, MAX_GAME_LIFETIME_SECONDS)
    .exec();
};

type DeletePlayerTokenParams = TokenParams & { gameId: Game["id"] };

export const deletePlayerToken = async ({
  token,
  gameId,
}: DeletePlayerTokenParams): Promise<void> => {
  await getRedisClient()
    .multi()
    .del(buildTokenKey({ token }))
    .srem(buildGameKeys({ gameId }).tokens, token)
    .exec();
};

export const findTokenByGameAndPlayer = async ({
  gameId,
  playerIndex,
}: PlayerSlotParams): Promise<Token | undefined> => {
  const redis = getRedisClient();
  const tokens = await redis.smembers(buildGameKeys({ gameId }).tokens);
  const pipeline = redis.pipeline();

  for (const token of tokens) {
    pipeline.hget(buildTokenKey({ token }), "playerIndex");
  }

  const replies = (await pipeline.exec()) ?? [];

  return tokens.find((_, index) => replies[index]?.[1] === String(playerIndex));
};

type DeleteTokensByGameParams = { gameId: Game["id"] };

export const deleteTokensByGame = async ({
  gameId,
}: DeleteTokensByGameParams): Promise<void> => {
  const redis = getRedisClient();
  const tokensKey = buildGameKeys({ gameId }).tokens;
  const tokens = await redis.smembers(tokensKey);

  await redis.del(
    tokensKey,
    ...tokens.map((token) => buildTokenKey({ token })),
  );
};
