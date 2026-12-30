import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/atoms/Button";
import { Window } from "@/components/atoms/Window";
import { HomeStage } from "./_src/components/HomeStage";

export default function Home() {
  return (
    <HomeStage>
      <h1 className="absolute inset-x-0 top-7 flex justify-center motion-safe:animate-drop-in">
        <Image
          src="/art/classic/logo.png"
          alt="Rock Paper Scissors"
          width={192}
          height={73}
          priority
          unoptimized
          className="h-auto w-96 [image-rendering:pixelated]"
        />
      </h1>

      <Window
        asChild
        data-mute-place="above-menu"
        className="absolute inset-x-2 bottom-2 grid gap-3 wide:inset-x-auto wide:left-1/2 wide:w-[37.5rem] wide:-translate-x-1/2 wide:grid-cols-2"
      >
        <nav aria-label="Play">
          <Button asChild variant="main">
            <Link href="/create">Create a game</Link>
          </Button>
          <Button asChild>
            <Link href="/join">Join with a code</Link>
          </Button>
        </nav>
      </Window>
    </HomeStage>
  );
}
