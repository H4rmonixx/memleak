import { isDirection, isGame, type Play } from "@/lib/study/games";

const STORAGE_KEY = "memleak-last-play";
const DEFAULT_PLAY: Play = { game: "flashcards", direction: "forward" };

/** The last choice in this browser. Not for rendering on the server. */
export function readLastPlay(): Play {
  try {
    const play = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return isGame(play?.game) && isDirection(play.direction)
      ? { game: play.game, direction: play.direction }
      : DEFAULT_PLAY;
  } catch {
    return DEFAULT_PLAY;
  }
}

export function saveLastPlay(play: Play) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(play));
  } catch {
    // Storage can be turned off; the choice is then not remembered.
  }
}
