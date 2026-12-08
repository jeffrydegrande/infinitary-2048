# infinitary-2048

A 2048 game as a side panel for Infinitary: slide the tiles, merge equal numbers, and reach 2048.

![The 2048 panel docked in Infinitary in the light theme: its header with the title, the score and best score with the New game button, and a finished board in the original colors](docs/screenshot.png)

## Play

It plays like the original game, with clicks added:

- **Keys:** click the board (or move focus into the panel), then use the arrow keys, the vim keys `H` `J` `K` `L`, or `W` `A` `S` `D`. `R` starts a new game.
- **Swipe:** swipe across the board on a touch screen, or drag across it with the mouse.
- **Click:** click or tap near a side of the board to move the tiles toward that side.
- **New game** starts over. The current game and your best score are kept, so they survive a restart.

When the panel is folded, its header shows the score and the best score.

## Add it to Infinitary

Infinitary can add a panel from a git address. Give it this repository's address:

```
https://github.com/jeffrydegrande/infinitary-2048.git
```

The panel reads none of the app's data and reaches no outside service. It keeps only the current game and the best score, in its own storage.

## Files

| File | What it holds |
|---|---|
| `manifest.json` | The panel's title, where it docks, and its version |
| `panel.tsx` | The panel: board, score, keys, swipes and clicks |
| `game.ts` | The rules of 2048, free of React |
| `board.css` | The board's layout and the original 2048 tile and board colors |

## Credits

2048 is a game by Gabriele Cirulli ([gabrielecirulli/2048](https://github.com/gabrielecirulli/2048)). The tile and board colors in `board.css` come from it, used under its MIT License; its notice is in [LICENSE](LICENSE).

## License

MIT, see [LICENSE](LICENSE).
