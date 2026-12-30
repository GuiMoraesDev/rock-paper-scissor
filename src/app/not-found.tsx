import { StatusScreen } from "./(pages)/_src/components/StatusScreen";

export default function NotFound() {
  return (
    <StatusScreen
      data-testid="page-not-found"
      title="Page not found"
      message="There is nothing at this address."
      line="Wrong turn."
    />
  );
}
