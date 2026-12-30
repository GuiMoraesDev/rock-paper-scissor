import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "@/components/atoms/Toaster";
import { submitTimeout } from "@/services/game.api";

const EARLY_TIMEOUT_GRACE_MS = 250;
const MAX_RETRIES = 8;
const ROUND_MOVED_ON_STATUS = 409;
const TOO_EARLY_STATUS = 425;

const readStatus = (error: Error): number | undefined =>
  isAxiosError(error) ? error.response?.status : undefined;

export const useTimeoutRoundMutation = () =>
  useMutation({
    mutationFn: submitTimeout,
    retry: (failureCount, error) =>
      readStatus(error) !== ROUND_MOVED_ON_STATUS && failureCount < MAX_RETRIES,
    retryDelay: EARLY_TIMEOUT_GRACE_MS,
    onError: (error) => {
      const status = readStatus(error);
      if (status === ROUND_MOVED_ON_STATUS || status === TOO_EARLY_STATUS)
        return;

      toast.error(error.message);
    },
  });
