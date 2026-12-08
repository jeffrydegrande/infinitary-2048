# infinitary-2048

A 2048 game as a side panel for Infinitary: slide the tiles, merge equal numbers, and reach 2048.

## Play

- **Keys:** click the board (or move focus to it), then use the arrow keys. `W` `A` `S` `D` and `H` `J` `K` `L` work too.
- **Swipe:** drag across the board with a finger, a pen or the mouse.
- **Click:** click near a side of the board to move the tiles toward that side.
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
| `board.css` | The board's layout and its warm tile colors |

## License

MIT, see [LICENSE](LICENSE).
