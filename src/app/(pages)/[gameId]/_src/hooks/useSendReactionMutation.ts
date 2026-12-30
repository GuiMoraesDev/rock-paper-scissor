import { useMutation } from "@tanstack/react-query";
import { toast } from "@/components/atoms/Toaster";
import { sendReaction } from "@/services/reactions.api";

export const useSendReactionMutation = () =>
  useMutation({
    mutationFn: sendReaction,
    onError: (err: Error) => toast.error(err.message),
  });
