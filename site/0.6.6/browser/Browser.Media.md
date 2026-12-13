## Browser.Media  (browser 0.1.0)

Builds for js, wasm only.

Media queries: what CSS's `@media` asks about the reader's screen and
settings, asked by the program.

    Browser.Media.matches "(prefers-reduced-motion: reduce)"
    Browser.Media.matches "(prefers-color-scheme: dark)"
    Browser.Media.matches "(max-width: 600px)"

A program that draws its own motion, as a game does on a canvas, asks for
`prefers-reduced-motion` and keeps still for a reader who asks it to. One that
only styles its page needs none of this: CSS's own `@media` does it.

```geng
matches : String -> Task x Bool
```

Whether the query matches now. A string that is not a media query never
matches.

```geng
onChange : String -> (Bool -> msg) -> Source msg -> Task x Listener
```

Hear the query start or stop matching, as the reader changes a setting or
the window's size: the message has whether it matches now. It does not send
what matches when it starts; [`matches`](#matches) says that.

- ownership: keeps `toMsg` after it returns
