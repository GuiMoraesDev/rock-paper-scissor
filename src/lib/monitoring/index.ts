import {
  sentryCaptureError,
  sentryLogDebug,
  sentryLogError,
  sentryLogInfo,
  sentryLogWarn,
  sentryTrackAction,
  sentryTrackMetric,
} from "./sentry";

type LogContext = Record<string, string | number | boolean>;

type LogParams = {
  message: string;
  context?: LogContext;
};

export const log = {
  debug: ({ message, context }: LogParams): void =>
    sentryLogDebug(message, context),
  info: ({ message, context }: LogParams): void =>
    sentryLogInfo(message, context),
  warn: ({ message, context }: LogParams): void =>
    sentryLogWarn(message, context),
  error: ({ message, context }: LogParams): void =>
    sentryLogError(message, context),
};

type CaptureErrorParams = {
  error: unknown;
  context?: Record<string, unknown>;
};

export const captureError = ({ error, context }: CaptureErrorParams): void =>
  sentryCaptureError(error, context);

type GameAction =
  | "game_created"
  | "game_joined"
  | "ai_player_added"
  | "player_ready"
  | "game_started"
  | "move_submitted"
  | "round_advanced"
  | "round_timed_out"
  | "game_finished"
  | "rematch_requested"
  | "rematch_accepted"
  | "rematch_denied"
  | "player_kicked"
  | "player_left"
  | "page_view";

type ActionAttributes = Record<string, string | number | boolean>;

type TrackActionParams = {
  action: GameAction;
  attributes?: ActionAttributes;
};

export const trackAction = ({ action, attributes }: TrackActionParams): void =>
  sentryTrackAction(action, attributes);

type TrackMetricParams = {
  name: string;
  value: number;
  attributes?: ActionAttributes;
};

export const trackMetric = ({
  name,
  value,
  attributes,
}: TrackMetricParams): void => sentryTrackMetric(name, value, attributes);
