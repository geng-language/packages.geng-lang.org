## Html  (browser 0.1.0)

Builds for js, wasm only, because it names VirtualDom.

HTML, as a virtual DOM that `Browser` draws and keeps up to date. The
names are stock Gren's and Elm's.

An element function takes its attributes and its children, each an `Array`:

    div [ Html.Attributes.class "greeting" ] [ text "Hello" ]

## Primitives

```geng
type alias Html msg =
    Node msg
```

A piece of a page, whose events make `msg`s.

```geng
type alias Attribute msg =
    Attribute msg
```

An attribute, property, style or event handler of an element.

```geng
text : String -> Html msg
```

Text, escaped: it is never read as HTML.

```geng
node : String -> Array (Attribute msg) -> Array (Html msg) -> Html msg
```

An element by its tag name, for one this module has no function for. A
`script` element is made a `p`, as stock's is, since a page's scripts are
the program's own business.

An `iframe`'s children are put in the `iframe` element, not in the page it
shows, as the DOM does with any element's children, and a browser shows
none of them. Give it its page with `Html.Attributes.src` and the page's
URL. A `srcdoc` is not a way: its value is a page of HTML, and an attribute
or property of that name is kept from the page as `data-srcdoc`, as
`innerHTML` is.

```geng
map : (a -> b) -> Html a -> Html b
```

Turn the messages a piece of a page makes into another type, so that a
part of a program can have messages of its own.

```geng
foreign : String -> Array (Attribute msg) -> Html msg
```

An element whose contents are JavaScript's, for a canvas a program draws
with JavaScript or a custom element. The diff
makes it once and then keeps its attributes, properties, styles and handlers
up to date as for any element, but never looks inside it, so what JavaScript
puts there stays across redraws.

    Html.foreign "board-canvas"
        [ Attr.id "board"
        , Attr.property "frame" (Json.Encode.int model.frame)
        , Events.on "stroke" (Events.map Stroke strokeDecoder)
        ]

A value reaches the element through a property, which a custom element can
take with a setter, and the element tells the program through an event of
its own, which a handler decodes. The element is new, and what was inside it
lost, when its tag changes or when the diff no longer finds it in the same
place among its siblings, so give it a place that does not move. A custom
element hears both through its `connectedCallback` and
`disconnectedCallback`.

## Headings

```geng
h1 : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<h1>`

```geng
h2 : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<h2>`

```geng
h3 : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<h3>`

```geng
h4 : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<h4>`

```geng
h5 : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<h5>`

```geng
h6 : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<h6>`

## Grouping content

```geng
div : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<div>`

```geng
p : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<p>`

```geng
hr : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<hr>`

```geng
pre : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<pre>`

```geng
blockquote : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<blockquote>`

## Text

```geng
span : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<span>`

```geng
a : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<a>`

```geng
code : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<code>`

```geng
em : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<em>`

```geng
strong : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<strong>`

```geng
i : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<i>`

```geng
b : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<b>`

```geng
u : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<u>`

```geng
s : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<s>`

```geng
small : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<small>`

```geng
sub : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<sub>`

```geng
sup : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<sup>`

```geng
br : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<br>`

## Lists

```geng
ol : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<ol>`

```geng
ul : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<ul>`

```geng
li : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<li>`

```geng
dl : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<dl>`

```geng
dt : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<dt>`

```geng
dd : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<dd>`

## Embedded content

```geng
img : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<img>`

```geng
video : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<video>`

```geng
audio : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<audio>`

```geng
source : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<source>`

```geng
canvas : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<canvas>`

## Forms and inputs

```geng
form : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<form>`

```geng
input : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<input>`

```geng
textarea : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<textarea>`

```geng
button : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<button>`

```geng
select : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<select>`

```geng
option : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<option>`

```geng
label : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<label>`

```geng
fieldset : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<fieldset>`

```geng
legend : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<legend>`

## Sections

```geng
main_ : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<main>`

```geng
section : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<section>`

```geng
nav : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<nav>`

```geng
article : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<article>`

```geng
aside : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<aside>`

```geng
header : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<header>`

```geng
footer : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<footer>`

## Figures

```geng
figure : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<figure>`

```geng
figcaption : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<figcaption>`

## Tables

```geng
table : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<table>`

```geng
caption : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<caption>`

```geng
thead : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<thead>`

```geng
tbody : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<tbody>`

```geng
tfoot : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<tfoot>`

```geng
tr : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<tr>`

```geng
td : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<td>`

```geng
th : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<th>`

## Ruby annotations

```geng
ruby : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<ruby>`

```geng
rt : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<rt>`

```geng
rp : Array (Attribute msg) -> Array (Html msg) -> Html msg
```

`<rp>`
