## Browser.Storage  (browser 0.1.0)

Builds for js, wasm only.

The browser's web storage: strings kept under string keys, in one of two
areas. `Local` (`localStorage`) keeps them for every page of the site, after
the browser is closed. `Session` (`sessionStorage`) keeps them for this tab
only, until it is closed.

    Browser.Storage.get Browser.Storage.Local "settings"
        |> Task.map (Maybe.withDefault defaultSettings)

A value that is not a string is the program's to encode, with `Json.Encode`
for instance, and to decode when it is read back.

Every task fails when the page cannot store: see [`Error`](#Error). A program
that plays on without storage says so once:

    Browser.Storage.get Browser.Storage.Local "progress"
        |> Task.onError (\_ -> Task.succeed Nothing)

```geng
type Area
    = Local
    | Session
```

Which of the browser's two storage areas: `Local` lasts, `Session` ends
with the tab.

- implicit instances: Eq Area, Ord Area, Inspect Area

```geng
get : Area -> String -> Task Error (Maybe String)
```

The value kept under a key, or `Nothing` when there is none. An empty
string that was stored comes back as `Just ""`.

```geng
set : Area -> String -> String -> Task Error {}
```

Keep a value under a key, in place of any value it had.

```geng
remove : Area -> String -> Task Error {}
```

Take a key and its value away. A key that is not there is not an error.

```geng
keys : Area -> Task Error (Array String)
```

Every key in the area, sorted.

```geng
clear : Area -> Task Error {}
```

Take every key in the area away.

```geng
type Error
    = Unavailable String
    | Full
```

Why a storage task failed.

  - `Unavailable` is a page that cannot store at all, with the browser's own
    reason: storage turned off in the browser's settings, a sandboxed frame,
    some browsers' private windows.
  - `Full` is a write past the site's quota, a few megabytes in every engine
    the gate runs. Nothing is written.

- implicit instances: Eq Error, Ord Error, Inspect Error

## Other tabs

```geng
onChange : (Change -> msg) -> Source msg -> Task x Listener
```

Changes other pages make, for `Command.listen`:

    Command.listen (Browser.Storage.onChange StorageChanged) Watching

The browser tells a page only about the changes of other pages of the same
site, never its own. For `Local`, those are the site's other tabs and frames.
For `Session`, they are only other frames in the same tab, since each tab has
its own session area. Changes in one area arrive in the order they were made,
but one area's changes are not ordered against the other's: Chromium can
report a `Session` change before an earlier `Local` one. A page that cannot
store hears nothing.

- ownership: keeps `tagger` after it returns
- ownership: may call `tagger` more than once

```geng
type alias Change =
    { area : Area, key : Maybe String, oldValue : Maybe String, newValue : Maybe String }
```

A change another page made, as [`onChange`](#onChange) reports it: the
area, the key, and the value before and after. `key` is `Nothing` when the
other page cleared the whole area. `newValue` is `Nothing` when the key was
removed, and `oldValue` is `Nothing` when it was new.
