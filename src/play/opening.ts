import { NAME, type Game, type Hero } from "./game";
import { openSlow, SURE } from "./learn";
import { naming } from "./naming";

const music = "Music Box";

/** Asks who the player is. Changes nothing itself: `done` gets both answers once they are sure. */
export function askWho(game: Game, done: (hero: Hero, name: string) => void): void {
  const askName = (hero: Hero) => {
    const screen = naming(
      "What’s your name?",
      (name) => {
        game.close(screen);
        confirm(hero, name ?? NAME);
      },
      () => game.clock,
    );
    game.open(Object.assign(screen, { music }));
  };
  const confirm = (hero: Hero, name: string) => {
    const close = () => game.close(sure);
    const yes = () => {
      close();
      done(hero, name);
    };
    const change = () => {
      close();
      askWho(game, done);
    };
    const rows = [
      { label: "That’s me", help: `You’re ${name}.`, go: yes },
      { label: "Change", help: "Choose again.", go: change },
    ];
    // Through the row, so a second press of Skip is ignored too.
    const sure = openSlow(game, SURE, rows, () => sure.rows[1].go());
    Object.assign(sure, { music });
  };
  const pick = (hero: Hero) => () => {
    game.close(who);
    askName(hero);
  };
  const rows = [
    { label: "Boy", help: "Who are you?", go: pick("boy") },
    { label: "Girl", help: "Who are you?", go: pick("girl") },
  ];
  const who = openSlow(game, SURE, rows, () => {});
  Object.assign(who, { music, b: "" });
}
