## Svg.Attributes  (browser 0.1.0)

Builds for js, wasm only, because it names VirtualDom.

The attributes of SVG elements, each a string as SVG writes it: lengths
in the user's units or with a CSS unit, colors as CSS names them, and
`url(#id)` for a gradient, pattern, clip path, mask or marker.

    Svg.line [ x1 "0", y1 "0", x2 "100", y2 "100", stroke "red", strokeWidth "2" ] []

Event handlers are `Html.Events`'s, and work on SVG elements as they do on
HTML ones.

```geng
attribute : String -> String -> Attribute msg
```

An attribute by its name, for one this module has no function for. An
`on…` attribute is refused, as `Html.Attributes.attribute` refuses one, and
so is a `javascript:` value.

```geng
viewBox : String -> Attribute msg
```

The coordinates of the drawing, `"minX minY width height"`, scaled to the element's size.

```geng
preserveAspectRatio : String -> Attribute msg
```

How a `viewBox` of another shape than the element fits it, as `"xMidYMid meet"`.

```geng
width : String -> Attribute msg
```

A width, in the user's units or with a CSS unit.

```geng
height : String -> Attribute msg
```

A height, in the user's units or with a CSS unit.

```geng
x : String -> Attribute msg
```

A horizontal position.

```geng
y : String -> Attribute msg
```

A vertical position.

```geng
x1 : String -> Attribute msg
```

Where a `line` or a `linearGradient` starts, horizontally.

```geng
y1 : String -> Attribute msg
```

Where a `line` or a `linearGradient` starts, vertically.

```geng
x2 : String -> Attribute msg
```

Where a `line` or a `linearGradient` ends, horizontally.

```geng
y2 : String -> Attribute msg
```

Where a `line` or a `linearGradient` ends, vertically.

```geng
cx : String -> Attribute msg
```

The center of a `circle`, an `ellipse` or a `radialGradient`, horizontally.

```geng
cy : String -> Attribute msg
```

The center of a `circle`, an `ellipse` or a `radialGradient`, vertically.

```geng
r : String -> Attribute msg
```

A `circle`'s or a `radialGradient`'s radius.

```geng
rx : String -> Attribute msg
```

An `ellipse`'s horizontal radius, or how round a `rect`'s corners are.

```geng
ry : String -> Attribute msg
```

An `ellipse`'s vertical radius, or how round a `rect`'s corners are.

```geng
dx : String -> Attribute msg
```

A shift of text, horizontally.

```geng
dy : String -> Attribute msg
```

A shift of text, vertically.

```geng
d : String -> Attribute msg
```

A `path`'s commands, as `"M 10 10 L 90 90"`.

```geng
points : String -> Attribute msg
```

A `polygon`'s or a `polyline`'s points, as `"0,0 10,0 10,10"`.

```geng
transform : String -> Attribute msg
```

A transformation, as `"rotate(45 50 50)"` or `"translate(10 0) scale(2)"`.

```geng
fill : String -> Attribute msg
```

The paint inside a shape: a color, `"none"`, or `"url(#id)"` for a gradient or pattern.

```geng
fillOpacity : String -> Attribute msg
```

How opaque the fill is, from `"0"` to `"1"`.

```geng
fillRule : String -> Attribute msg
```

Which parts of a crossing shape are inside: `"nonzero"` or `"evenodd"`.

```geng
stroke : String -> Attribute msg
```

The paint of a shape's outline, as `fill` takes.

```geng
strokeWidth : String -> Attribute msg
```

How wide the outline is.

```geng
strokeOpacity : String -> Attribute msg
```

How opaque the outline is, from `"0"` to `"1"`.

```geng
strokeLinecap : String -> Attribute msg
```

How a line's ends are drawn: `"butt"`, `"round"` or `"square"`.

```geng
strokeLinejoin : String -> Attribute msg
```

How a line's corners are drawn: `"miter"`, `"round"` or `"bevel"`.

```geng
strokeDasharray : String -> Attribute msg
```

Dashes and gaps along the outline, as `"4 2"`.

```geng
strokeDashoffset : String -> Attribute msg
```

How far into the dash pattern the outline starts.

```geng
opacity : String -> Attribute msg
```

How opaque the element and its children are, from `"0"` to `"1"`.

```geng
color : String -> Attribute msg
```

The color `currentColor` names.

```geng
visibility : String -> Attribute msg
```

`"visible"` or `"hidden"`.

```geng
display : String -> Attribute msg
```

`"none"` draws nothing.

```geng
class : String -> Attribute msg
```

Class names, separated by spaces, for CSS. `Html.Attributes.class` does not work on SVG: it sets a property SVG elements do not have.

```geng
id : String -> Attribute msg
```

The element's id, which `url(#id)` and `href` name.

```geng
href : String -> Attribute msg
```

What a `use` copies, or an `image`'s source. A `javascript:` URL is refused.

```geng
offset : String -> Attribute msg
```

Where a gradient's `stop` is, from `"0"` to `"1"` or as a percentage.

```geng
stopColor : String -> Attribute msg
```

A gradient `stop`'s color.

```geng
stopOpacity : String -> Attribute msg
```

How opaque a gradient `stop` is.

```geng
gradientUnits : String -> Attribute msg
```

Whether a gradient's coordinates are the shape's box (`"objectBoundingBox"`) or the drawing's (`"userSpaceOnUse"`).

```geng
gradientTransform : String -> Attribute msg
```

A transformation of a gradient.

```geng
clipPath : String -> Attribute msg
```

The `clipPath` that clips this element, as `"url(#id)"`.

```geng
mask : String -> Attribute msg
```

The `mask` of this element, as `"url(#id)"`.

```geng
markerStart : String -> Attribute msg
```

The `marker` drawn at a path's first vertex, as `"url(#id)"`.

```geng
markerMid : String -> Attribute msg
```

The `marker` drawn at a path's middle vertices, as `"url(#id)"`.

```geng
markerEnd : String -> Attribute msg
```

The `marker` drawn at a path's last vertex, as `"url(#id)"`.

```geng
markerWidth : String -> Attribute msg
```

A `marker`'s width.

```geng
markerHeight : String -> Attribute msg
```

A `marker`'s height.

```geng
refX : String -> Attribute msg
```

The point of a `marker` that sits on the vertex, horizontally.

```geng
refY : String -> Attribute msg
```

The point of a `marker` that sits on the vertex, vertically.

```geng
orient : String -> Attribute msg
```

How a `marker` turns: `"auto"` follows the path.

```geng
patternUnits : String -> Attribute msg
```

Whether a `pattern`'s tile is in the shape's box or the drawing's coordinates.

```geng
fontFamily : String -> Attribute msg
```

The font of text.

```geng
fontSize : String -> Attribute msg
```

The size of text.

```geng
fontWeight : String -> Attribute msg
```

How bold text is.

```geng
textAnchor : String -> Attribute msg
```

Which point of text its `x` is: `"start"`, `"middle"` or `"end"`.

```geng
dominantBaseline : String -> Attribute msg
```

Which line of text its `y` is, as `"middle"` or `"hanging"`.

```geng
pointerEvents : String -> Attribute msg
```

Which parts of an element take the pointer: `"none"` lets clicks through.

```geng
cursor : String -> Attribute msg
```

The pointer's look over the element.
