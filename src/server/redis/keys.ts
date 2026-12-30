import type { Game, Token } from "@/@types/game.types";

type BuildGameKeysParams = { gameId: Game["id"] };

type GameKeys = {
  meta: string;
  players: string;
  rounds: string;
  tokens: string;
};

export const buildGameKeys = ({ gameId }: BuildGameKeysParams): GameKeys => ({
  meta: `game:${gameId}:meta`,
  players: `game:${gameId}:players`,
  rounds: `game:${gameId}:rounds`,
  tokens: `game:${gameId}:tokens`,
});

type BuildTokenKeyParams = { token: Token };

export const buildTokenKey = ({ token }: BuildTokenKeyParams): string =>
  `token:${token}`;

type BuildReactionCooldownKeyParams = BuildGameKeysParams & {
  playerIndex: number;
};

export const buildReactionCooldownKey = ({
  gameId,
  playerIndex,
}: BuildReactionCooldownKeyParams): string =>
  `game:${gameId}:reaction:${playerIndex}`;

export const buildGameChannel = ({ gameId }: BuildGameKeysParams): string =>
  `game:${gameId}:events`;

export const buildPresenceKey = ({ token }: BuildTokenKeyParams): string =>
  `presence:${token}`;
