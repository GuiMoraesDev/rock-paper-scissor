import { describe, expect, it } from "vitest";
import { CARD_BACKS } from "@/constants/card-backs.constants";
import { createGameSchema } from "../createGame/schema";
import { joinGameSchema } from "../joinGame/schema";

const createBody = { playerName: "Ana", rounds: 3 };
const joinBody = { playerName: "Bia", gameId: "ABC123" };

describe.each([
  { name: "createGameSchema", schema: createGameSchema, body: createBody },
  { name: "joinGameSchema", schema: joinGameSchema, body: joinBody },
])("$name cardBack", ({ schema, body }) => {
  it.each(CARD_BACKS)("accepts $id", ({ id }) => {
    expect(schema.parse({ ...body, cardBack: id }).cardBack).toBe(id);
  });

  it("falls back to the coin when an older client sends none", () => {
    expect(schema.parse(body).cardBack).toBe("coin");
  });

  it("rejects an unknown card back", () => {
    expect(schema.safeParse({ ...body, cardBack: "dragon" }).success).toBe(
      false,
    );
  });
});
