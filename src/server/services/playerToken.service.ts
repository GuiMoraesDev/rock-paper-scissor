import crypto from "node:crypto";
import type { Game, PlayerMeta, Token } from "@/@types/game.types";
import { playerTokens } from "../models/playerTokens.model";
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

const verifyToken = (
  token: string,
): { payload: TokenPayload; meta: PlayerMeta } | null => {
  const dotIndex = token.indexOf(".");
  if (dotIndex === -1) return null;

  const encoded = token.substring(0, dotIndex);
  const signature = token.substring(dotIndex + 1);

  // Verify HMAC signature — prevents forgery
  const expectedSignature = sign(encoded);
  if (
    !crypto.timingSafeEqual(
      Buffer.from(signature, "base64url"),
      Buffer.from(expectedSignature, "base64url"),
    )
  ) {
    return null;
  }

  const payload = decodePayload(encoded);
  if (!payload) return null;

  // Verify token is still registered (revocable)
  const meta = getPlayerMeta(token);
  if (!meta) return null;

  // Verify payload matches stored meta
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

  const verified = verifyToken(token);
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

  // Verify token's gameId matches the route param
  if (meta.gameId !== gameId) {
    return {
      success: false,
      response: Response.json(
        { error: "Token does not match this game" },
        { status: 403 },
      ),
    };
  }

  // Verify game still exists
  if (!(await getGameById({ id: gameId }))) {
    return {
      success: false,
      response: Response.json({ error: "Game not found" }, { status: 404 }),
    };
  }

  // Verify role authorization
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

  const verified = verifyToken(token);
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

export const getPlayerMeta = (token: Token): PlayerMeta | undefined => {
  return playerTokens.get(token);
};

type SetPlayerTokenParams = { token: Token; meta: PlayerMeta };

export const setPlayerToken = ({ token, meta }: SetPlayerTokenParams): void => {
  playerTokens.set(token, meta);
};

export const deletePlayerToken = (token: Token): void => {
  playerTokens.delete(token);
};

export const findTokenByGameAndPlayer = ({
  gameId,
  playerIndex,
}: PlayerSlotParams): Token | undefined => {
  let found: string | undefined;

  playerTokens.forEach((meta, token) => {
    if (meta.gameId === gameId && meta.playerIndex === playerIndex) {
      found = token;
    }
  });

  return found;
};

export const deleteTokensByGame = (gameId: Game["id"]): void => {
  const tokensToDelete: Array<Token> = [];

  playerTokens.forEach((meta, token) => {
    if (meta.gameId === gameId) {
      tokensToDelete.push(token);
    }
  });

  tokensToDelete.forEach((token) => {
    playerTokens.delete(token);
  });
};

export const getActiveConnectionCount = () => {
  return playerTokens.size;
};
