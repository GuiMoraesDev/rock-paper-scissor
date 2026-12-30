import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

HTMLCanvasElement.prototype.getContext = () => null;
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
};
window.matchMedia = ((query: string) => ({
  matches: query.includes("reduced-motion"),
})) as typeof window.matchMedia;

vi.mock("@/services/lobby.api");
vi.mock("@/services/game.api");
