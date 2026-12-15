## Browser.Navigation  (browser 0.1.0)

Builds for js, wasm only.

The page's address: reading it, changing it, and hearing it change, from
the program, a link, a form, or Back and Forward.

A program that is the whole site takes its links over, so that a link changes
the address and the view without loading a page, and routes on every change:

    update msg model =
        when msg is
            Listening listener ->
                { model = { model | navigation = Just listener }, command = Command.none }

            AddressChanged change ->
                { model = { model | page = route change.url }, command = Command.none }

            ...

    init =
        { model = initial
        , command =
            Command.listen
                (Browser.Navigation.onChange Browser.Navigation.AllLinks AddressChanged)
                Listening
        }

A program reads its first address with [`address`](#address), since the
listener hears only what changes after it starts.

There is no key and no `Browser.application`: any program may change the
address, and the program's node is all it draws, so the rest of the page is
left alone.

```geng
address : Task Error Url
```

The page's address now.

```geng
pushUrl : String -> Task Error {}
```

Change the address to this URL, adding an entry to the history, so Back
comes back here; nothing is loaded and nothing scrolls. The URL is read as a
link's `href` is, against the page's address, so a path, a query or a whole
URL all do:

    Browser.Navigation.pushUrl "?room=AB12"
    Browser.Navigation.pushUrl "/rooms"

The model is not changed: the change comes back through
[`onChange`](#onChange), as a link's does, so a program routes in one place.

```geng
replaceUrl : String -> Task Error {}
```

As [`pushUrl`](#pushUrl), in place of the history's current entry, so Back
does not come back to the address it replaced.

```geng
back : Task x {}
```

Go back one entry in the history, as the browser's Back does.

```geng
forward : Task x {}
```

Go forward one entry in the history, as the browser's Forward does.

```geng
load : String -> Task Error Never
```

Leave the page for this URL, read as a link's `href` is. It always loads:
a URL that differs from the page's only in its fragment reloads the page at
that fragment.

```geng
reload : Task x Never
```

Load the page again.

```geng
type Error
    = NotAUrl String
    | OtherOrigin String
    | Refused String
```

Why a task failed, with the URL it was given.

  - `NotAUrl` is a string that is not a URL, even resolved against the page's
    address, or a page address that does not read as a `Url`, such as
    `about:blank`.
  - `OtherOrigin` is a URL of another site, whose address a page cannot take:
    [`load`](#load) goes there.
  - `Refused` is the browser refusing to change the address, with its reason,
    as some do for a `file:` page.

- implicit instances: Eq Error, Ord Error, Inspect Error

## Changes

```geng
onChange : Links -> (Change -> msg) -> Source msg -> Task x Listener
```

Hear every change of the page's address, the program's own included, and
take over the links `Links` names.

After a link or form taken over, the browser scrolls to the top of the page
(or to the fragment the URL names) once the view of the change is drawn; after
Back and Forward, it scrolls back to where the reader was. A change the
program makes with `pushUrl` or `replaceUrl` scrolls nothing.

In a browser without the Navigation API (before Safari 26.2 and Firefox
147: see [`supported`](#supported)) it hears nothing and takes nothing over,
so the program's links load pages, which works when the server serves the
program at each of its paths and the program reads its [`address`](#address)
when it starts.

- ownership: keeps `toMsg` after it returns
- ownership: may call `toMsg` more than once

```geng
type Links
    = AllLinks
    | LinksUnder String
    | NoLinks
```

Which of the page's links, and forms that get, the program takes over:
the address changes and a [`Change`](#Change) is sent, with no page load.

  - `AllLinks` takes every link and form to the page's own site.
  - `LinksUnder path` takes those whose path begins with `path`, such as
    `"/app/"`, and leaves the site's other pages to load as pages.
  - `NoLinks` takes none, and only hears the address change.

A link to another site, to a fragment of the page (`#part`), with a
`download` attribute or opened in another tab, and a form that posts, are
never taken: the browser does what it always does.

- implicit instances: Eq Links, Ord Links, Inspect Links

```geng
type alias Change =
    { url : Url, how : How }
```

The page's new address, and how it came to be.

```geng
type How
    = Pushed
    | Replaced
    | Traversed
```

How the address changed: an entry added to the history (a link, a form,
[`pushUrl`](#pushUrl), a fragment), the current entry replaced
([`replaceUrl`](#replaceUrl)), or a move through the history (Back,
Forward, [`back`](#back), [`forward`](#forward)).

- implicit instances: Eq How, Ord How, Inspect How

```geng
supported : Task x Bool
```

Whether the browser has the Navigation API, so that
[`onChange`](#onChange) hears changes and takes links over. Every browser has
had it since Safari 26.2 and Firefox 147.
