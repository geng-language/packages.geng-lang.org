## Html.Attributes  (browser 0.1.0)

Builds for js, wasm only, because it names VirtualDom.

Attributes, properties and styles of HTML elements. The names are stock
Gren's and Elm's.

An attribute is what the HTML says (`<input placeholder="…">`); a property is
what the element object holds (`input.value`). The two differ for an
element whose state a person changes: `value` and `checked` are properties,
so they are what the element shows now, not what it started with.

## Primitives

```geng
attribute : String -> String -> Attribute msg
```

An attribute by its name. A name beginning with `on` is made `data-on…`,
and a value that is a `javascript:` or `data:text/html` URL is made empty, as
in stock, since an event belongs in `Html.Events`.

```geng
property : String -> Value -> Attribute msg
```

A property of the element object, set to a JSON value.

```geng
style : String -> String -> Attribute msg
```

One CSS property: `style "color" "red"`.

```geng
map : (a -> b) -> Attribute a -> Attribute b
```

Turn the messages an attribute's event handler makes into another type.

## Common to every element

```geng
id : String -> Attribute msg
```

`id`

```geng
class : String -> Attribute msg
```

`class`

```geng
classList : Array { name : String, on : Bool } -> Attribute msg
```

The classes whose flag is true: `classList [ { name = "active", on = isActive } ]`.

```geng
title : String -> Attribute msg
```

`title`

```geng
hidden : Bool -> Attribute msg
```

`hidden`

```geng
lang : String -> Attribute msg
```

`lang`

```geng
dir : String -> Attribute msg
```

`dir`

```geng
tabindex : Int -> Attribute msg
```

`tabindex`

## Links and media

```geng
href : String -> Attribute msg
```

`href`

```geng
target : String -> Attribute msg
```

`target`

```geng
rel : String -> Attribute msg
```

`rel`

```geng
src : String -> Attribute msg
```

`src`

```geng
alt : String -> Attribute msg
```

`alt`

```geng
width : Int -> Attribute msg
```

`width`

```geng
height : Int -> Attribute msg
```

`height`

## Forms

```geng
name : String -> Attribute msg
```

`name`

```geng
type_ : String -> Attribute msg
```

`type`

```geng
value : String -> Attribute msg
```

`value`, the property: what an input shows now.

```geng
placeholder : String -> Attribute msg
```

`placeholder`

```geng
checked : Bool -> Attribute msg
```

`checked`

```geng
selected : Bool -> Attribute msg
```

`selected`

```geng
disabled : Bool -> Attribute msg
```

`disabled`

```geng
readonly : Bool -> Attribute msg
```

`readonly`

```geng
autofocus : Bool -> Attribute msg
```

`autofocus`

```geng
for : String -> Attribute msg
```

`for`
