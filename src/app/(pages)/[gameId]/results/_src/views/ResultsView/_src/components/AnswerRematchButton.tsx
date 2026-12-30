import { Button } from "@/components/atoms/Button";
import { useAcceptRematchMutation } from "../../../../hooks/useAcceptRematchMutation";
import { useDenyRematchMutation } from "../../../../hooks/useDenyRematchMutation";

type AnswerRematchButtonProps = {
  gameId: string;
};

export const AnswerRematchButton = ({ gameId }: AnswerRematchButtonProps) => {
  const acceptRematchMutation = useAcceptRematchMutation();
  const denyRematchMutation = useDenyRematchMutation();

  const handleAcceptRematch = () => {
    acceptRematchMutation.mutate({ gameId });
  };

  const handleDenyRematch = () => {
    denyRematchMutation.mutate({ gameId });
  };

  const isPending =
    acceptRematchMutation.isPending || denyRematchMutation.isPending;

  return (
    <div className="flex gap-4">
      <Button
        data-testid="accept-rematch-button"
        variant="main"
        disabled={isPending}
        onClick={handleAcceptRematch}
      >
        {acceptRematchMutation.isPending ? "..." : "Accept"}
      </Button>

      <Button
        data-testid="deny-rematch-button"
        disabled={isPending}
        onClick={handleDenyRematch}
      >
        {denyRematchMutation.isPending ? "..." : "Decline"}
      </Button>
    </div>
  );
};
