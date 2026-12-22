import { hasGame } from "@/server/services/game.service";

type RouteContext = { params: Promise<{ gameId: string }> };

export const GET = async (_request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  return Response.json({ exists: await hasGame({ gameId }) });
};
