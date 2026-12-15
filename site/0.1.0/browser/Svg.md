## Svg  (browser 0.1.0)

Builds for js, wasm only, because it names VirtualDom.

Scalable Vector Graphics in a page: shapes drawn in the coordinates of a
`viewBox`, scaled to the element's size.

    import Svg
    import Svg.Attributes as A

    shield : Float -> Html msg
    shield strength =
        Svg.svg [ A.viewBox "0 0 100 100", A.width "200" ]
            [ Svg.circle [ A.cx "50", A.cy "50", A.r "40", A.fill "none", A.stroke "teal", A.strokeWidth (String.fromFloat (strength * 8)) ] [] ]

An `Svg msg` is an `Html msg`: a drawing goes in a view wherever HTML does,
and `foreignObject` puts HTML back inside a drawing. `Html.Events` handlers
work on SVG elements as on HTML ones. Use `Svg.Attributes`, not
`Html.Attributes`, for SVG's attributes: `Html.Attributes.class` sets a
property that an SVG element does not have.

What the page's safety rules are for HTML they are here too: a `script`
element is made a `p`, an `on…` attribute and a `javascript:` URL are
refused, and an animation (`animate`, `set`) may not change an `href` or an
`on…` attribute, since its `values` could put a `javascript:` URL there one
step at a time.

```geng
type alias Svg msg =
    Node msg
```

A piece of a drawing, whose events make `msg`s. It is an `Html msg`.

```geng
type alias Attribute msg =
    Attribute msg
```

An attribute of an SVG element, or an event handler. It is an
`Html.Attribute msg`.

```geng
text : String -> Svg msg
```

A text node, escaped: it is never read as markup. Inside `text_` or
`tspan` it is what they draw.

```geng
node : String -> Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

An SVG element by its tag name, in the SVG namespace, for one this module
has no function for. A `script` element is made a `p`.

```geng
svg : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

The `<svg>` element, the root of a drawing in a page. Give it a `viewBox`, and its children's coordinates are the box's, scaled to the element's size.

```geng
g : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A group, for a `transform` or attributes its children share.

```geng
defs : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

Definitions that are not drawn: gradients, clip paths, markers and patterns, drawn where something names them by `id`.

```geng
title : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A title, which a browser shows as the tooltip of its parent shape.

```geng
desc : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A description of its parent, for assistive technology.

```geng
use : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A copy of the element its `href` names by `#id`.

```geng
symbol : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A drawing that is not shown itself, drawn where a `use` names it.

```geng
circle : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A circle, centered at `cx`, `cy`, of radius `r`.

```geng
ellipse : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

An ellipse, centered at `cx`, `cy`, of radii `rx` and `ry`.

```geng
line : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A line from `x1`, `y1` to `x2`, `y2`. It needs a `stroke` to be seen.

```geng
path : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A path, drawn by the commands of its `d`.

```geng
polygon : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A closed shape through its `points`.

```geng
polyline : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

An open line through its `points`.

```geng
rect : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A rectangle at `x`, `y`, `width` by `height`, with corners rounded by `rx` and `ry`.

```geng
image : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

An image, from its `href`, at `x`, `y`, `width` by `height`.

```geng
text_ : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

Text, at `x`, `y`. It is `text_` because `text` is a text node, as `Html.text` is.

```geng
tspan : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A run of text inside a `text_`, with attributes of its own.

```geng
foreignObject : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

HTML inside a drawing, at `x`, `y`, `width` by `height`.

```geng
linearGradient : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A gradient along a line, whose colors are its `stop`s.

```geng
radialGradient : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A gradient out from a center, whose colors are its `stop`s.

```geng
stop : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A color of a gradient, at its `offset`.

```geng
clipPath : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A shape that clips what names it with `clipPath`.

```geng
mask : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A mask, whose luminance is the opacity of what names it with `mask`.

```geng
pattern : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A tile that fills what names it with `fill` as `url(#id)`.

```geng
marker : Array (Attribute msg) -> Array (Svg msg) -> Svg msg
```

A shape drawn at a path's vertices, by `markerStart`, `markerMid` and `markerEnd`.
