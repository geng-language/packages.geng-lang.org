## Browser.Events  (browser 0.1.0)

Builds for js, wasm only, because it names Html.Events, VirtualDom.

Listeners on the window and the document, for `Command.listen`. Each is a
task that registers on the program's `Source` and answers the `Listener` that
removes it:

    Command.listen (Browser.Events.onResize Resized) Watching

The decoders are `Html.Events`', over the live event.

## The window

```geng
onResize : ({ width : Int, height : Int } -> msg) -> Source msg -> Task x Listener
```

The window's inner width and height in CSS pixels, at every change.

- ownership: keeps `tagger` after it returns
- ownership: may call `tagger` more than once

```geng
onAnimationFrame : (Float -> msg) -> Source msg -> Task x Listener
```

Every animation frame, with the frame's time in milliseconds
(`performance.now`), until removed.

- ownership: keeps `tagger` after it returns

```geng
onVisibilityChange : (Visibility -> msg) -> Source msg -> Task x Listener
```

Whether the page is visible, at every change: a tab put behind another,
a laptop's lid closed.

- ownership: keeps `tagger` after it returns
- ownership: may call `tagger` more than once

```geng
type Visibility
    = Visible
    | Hidden
```

Whether the page can be seen, as [`onVisibilityChange`](#onVisibilityChange)
reports it.

- implicit instances: Eq Visibility, Ord Visibility, Inspect Visibility

## The document

```geng
onKeyDown : Decoder msg -> Source msg -> Task x Listener
```

A key pressed anywhere in the document: `keydown`, read by the decoder,
as [`Html.Events.key`](Html.Events#key) reads which key.

- ownership: may keep a value of type msg twice

```geng
onKeyUp : Decoder msg -> Source msg -> Task x Listener
```

A key released anywhere in the document: `keyup`, read by the decoder.

- ownership: may keep a value of type msg twice

```geng
onClick : Decoder msg -> Source msg -> Task x Listener
```

A click anywhere in the document: `click`, read by the decoder.

- ownership: may keep a value of type msg twice

```geng
onMouseMove : Decoder msg -> Source msg -> Task x Listener
```

The pointer moving anywhere in the document: `mousemove`, read by the
decoder.

- ownership: may keep a value of type msg twice

```geng
onMouseDown : Decoder msg -> Source msg -> Task x Listener
```

A mouse button pressed anywhere in the document: `mousedown`, read by the
decoder.

- ownership: may keep a value of type msg twice

```geng
onMouseUp : Decoder msg -> Source msg -> Task x Listener
```

A mouse button released anywhere in the document: `mouseup`, read by the
decoder.

- ownership: may keep a value of type msg twice

## Any event

```geng
on : Target -> String -> Decoder msg -> Source msg -> Task x Listener
```

Any event on the document or the window, by its name, read by the
decoder. When the decoder fails, the event is ignored, so a decoder can pick
the events it wants:

    Browser.Events.on Browser.Events.Window "blur" (Html.Events.succeed Blurred)

- ownership: may keep a value of type msg twice

```geng
preventDefaultOn : Target -> String -> Decoder { message : msg, preventDefault : Bool } -> Source msg -> Task x Listener
```

As [`on`](#on), and the decoder also says whether the browser's own action
for the event is prevented: a key's scrolling, Backspace going back, `/`
opening find as you type. A game that reads the keyboard claims the keys it
reads, and leaves the rest, and a form field's keys, to the browser:

    Browser.Events.preventDefaultOn Browser.Events.Document
        "keydown"
        (Html.Events.map2
            (\key inField -> { message = Pressed key, preventDefault = not inField })
            Html.Events.key
            (Html.Events.at [ "target", "tagName" ] Html.Events.string
                |> Html.Events.map (\tag -> tag == "INPUT" || tag == "TEXTAREA")
            )
        )

Such a listener is not passive, so the browser waits for it, as it does for
[`Html.Events.preventDefaultOn`](Html-Events#preventDefaultOn).

- ownership: may keep a value of type msg twice

```geng
type Target
    = Document
    | Window
```

Where a listener of [`on`](#on) or [`preventDefaultOn`](#preventDefaultOn)
listens: the `document`, which every key and pointer event in the page reaches
unless a handler stops it, or the `window`, which has events of its own
(`blur` and `focus` when the player switches windows, `online`, `offline`,
`pagehide`).

- implicit instances: Eq Target, Ord Target, Inspect Target
