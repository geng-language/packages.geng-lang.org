## Html.Keyed  (browser 0.1.0)

Builds for js, wasm only, because it names VirtualDom.

Children with keys. A child is matched to the one of the same key in the
last view, not to the one at the same place, so inserting, removing or moving
a child keeps every other child's element, and what is in it: the text typed
into an input, a password field's contents, focus and scroll.

Without keys, a child put first in a list takes over the element the old first
child had, and each child after it the next one's. A field added above a
password field then moves the typed password into a plain-text field, which
shows it (browser#84).

    Html.Keyed.ul []
        (Array.map (\item -> { key = item.id, node = viewItem item }) items)

A key is unique among its siblings.

```geng
node : String -> Array (Attribute msg) -> Array { key : String, node : Html msg } -> Html msg
```

An element of any tag whose children have keys.

    Html.Keyed.node "form" [] [ { key = "user", node = userField } ]

- ownership: may keep a value of type msg twice

```geng
ul : Array (Attribute msg) -> Array { key : String, node : Html msg } -> Html msg
```

`<ul>`, its items with keys.

- ownership: may keep a value of type msg twice

```geng
ol : Array (Attribute msg) -> Array { key : String, node : Html msg } -> Html msg
```

`<ol>`, its items with keys.

- ownership: may keep a value of type msg twice
