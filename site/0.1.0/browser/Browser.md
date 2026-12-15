## Browser  (browser 0.1.0)

Builds for js, wasm only, because it names VirtualDom.

Programs in the browser. A program's `main` is a task, and a `Browser`
function is the task that draws it.

The view takes the place of the element it is drawn into: the view's root
becomes that element, with the root's tag and attributes. The element keeps
its `id`, and with it any `#app` rule of the page's CSS, only when the root
sets it too:

    view model =
        Html.div [ Html.Attributes.id "app" ] [ ... ]

A program that needs something from the page before it starts, such as the
reader's languages, reads it first and hands it to `init`, since `main` is a
task and nothing is drawn until the first task finishes:

    main : Task Never {}
    main =
        Browser.languages
            |> Task.andThen
                (\languages ->
                    Browser.element
                        { node = "app"
                        , init = { model = initial languages, command = Command.none }
                        , update = update
                        , view = view
                        }
                )

```geng
view : String -> Html Never -> Task x {}
```

Draw a page that does not change in place of the element with this id, or
of a new `<div>` with that id at the end of the body when the page has none.
Its events go nowhere, since nothing reads them.

    main : Task Never {}
    main =
        Browser.view "app" (Html.p [] [ Html.text "Hello" ])

```geng
sandbox : { node : String, init : model, update : msg -> model -> model, view : model -> Html msg } -> Task Never {}
```

A program with a model that only its messages change: draw `view` of the
model in place of the element `node` (or of a new `<div>` with that id), and on every
message the page makes, `update` the model and draw again.

    main : Task Never {}
    main =
        Browser.sandbox
            { node = "app"
            , init = 0
            , update = \msg count -> count + 1
            , view = \count -> Html.button [ Html.Events.onClick {} ] [ Html.text (String.fromInt count) ]
            }

Each message is drawn before the next is read, which is stock's order without
its wait for an animation frame.

- ownership: takes `program`
- ownership: may keep a value of type model twice
- ownership: may keep a value of type msg twice

```geng
element : { node : String, init : { model : model, command : Command msg }, update : msg -> model -> { model : model, command : Command msg }, view : model -> Html msg } -> Task Never {}
```

A program whose `update` also asks for work: tasks to run, listeners to
start or stop (`Command`). Draws as
`sandbox` does; each command runs in a process of its own, so a slow one does
not hold up the next message.

A command starts after the view of the model it came with is drawn, `init`'s
as well as `update`'s, so a task such as `Browser.Dom.focus` finds an element
that same model added, with no wait for a frame.

    main : Task Never {}
    main =
        Browser.element
            { node = "app"
            , init = { model = initial, command = Command.perform load }
            , update = update
            , view = view
            }

- ownership: takes `program`
- ownership: may keep a value of type msg twice
- ownership: may keep a value of type model twice

```geng
languages : Task x (Array String)
```

The languages the reader's browser asks for, most wanted first, as
language tags (`ko-KR`, `en`): `navigator.languages`, or `navigator.language`
alone when that list is empty, or an empty array when the browser names none,
so the program picks its own default.
