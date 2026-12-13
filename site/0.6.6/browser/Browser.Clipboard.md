## Browser.Clipboard  (browser 0.1.0)

Builds for js, wasm only.

The system clipboard.

```geng
copy : String -> Task Error {}
```

Put this text on the clipboard, as the reader's Ctrl+C would:

    CopyInvite ->
        { model = model
        , command =
            Command.perform
                (Browser.Clipboard.copy link
                    |> Task.map (\_ -> Copied)
                    |> Task.onError (\_ -> Task.succeed CopyFailed)
                )
        }

A page served over `https:`, or from `localhost`, has the browser's clipboard
API. A page served over plain `http:` to other machines, as a game on a home
network is, does not; there the text is copied the older way, from a hidden
text area, which every browser still does. So is text the clipboard API
refuses, as a browser whose settings deny the page the clipboard does.

```geng
type Error
    = Refused String
```

Why the text was not copied: the browser's reason. A browser copies only
while the reader is doing something, such as clicking, so a copy started by a
timer or a message from a server is refused; a page that is not focused is
refused too.

- implicit instances: Eq Error, Ord Error, Inspect Error
