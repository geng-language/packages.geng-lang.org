## Argparse.PrettyPrinter  (argparse 0.1.0)

Builds for every target.

This module lets you define how text should be formatted before printing
it to the terminal.


## Wrapping

[toString](#toString) does not wrap: `defaultOptions.maxColumns` is
the largest `Int`, so a `Document` comes out however long it is and the
terminal makes of it what it will. Give it a column budget with
[toStringWithOptions](#toStringWithOptions) and the text is broken to fit.
`Argparse.Program` does this for you — it passes the width of the terminal it
is talking to, falling back to 80 columns when there is no terminal to ask —
so a program built on it wraps its help and error output without doing
anything.

The dots below mark the unused columns of the budget.

[words](#words) breaks between words:

    PP.words "a description long enough to wrap"
        |> PP.toStringWithOptions
            { PP.defaultOptions | maxColumns = 20 }

    a description long··
    enough to wrap······

[text](#text) has no word boundaries to break at, so it breaks wherever the
budget runs out:

    a description long e
    nough to wrap·······

The lines a document wraps onto are rows of their own, so they open under the
same [indent](#indent) as the line they came from:

    PP.words "a description long enough to wrap"
        |> PP.indent
        |> PP.toStringWithOptions
            { PP.defaultOptions | maxColumns = 20 }

        a description···
        long enough to··
        wrap············

Inside a [block](#block), each part is laid out against the columns its
neighbours to the left have already taken — a part does not start at column 0
just because it is a document of its own:

    PP.block
        [ PP.text "--flag "
        , PP.words "a description long enough to wrap"
        ]
        |> PP.indent
        |> PP.toStringWithOptions
            { PP.defaultOptions | maxColumns = 30 }

        --flag a description long·
        enough to wrap············

Only the first line of a part is squeezed that way. Once it wraps it is
starting rows of its own, which get the whole width.

```geng
type Document
```

A `Document` represents formatted text.

- derived: Eq Document
- derived: Inspect Document

```geng
empty : Document
```

The empty [Document](#Document) takes up no space. It's analogous to the
empty `String`.

```geng
text : String -> Document
```

Turn a `String` into a [Document](#Document). Newlines are not respected,
if you want to spread text over multiple lines, use [verticalBlock](#verticalBlock).

Word boundaries are also not respected. If that's important to you, you might want
to use [words](#words). Under a column budget that means a long `text` is cut
wherever the budget runs out, mid-word if that is where it lands:

    PP.text "a description long enough to wrap"
        |> PP.toStringWithOptions
            { PP.defaultOptions | maxColumns = 20 }

    a description long e
    nough to wrap

```geng
words : String -> Document
```

Similar to [text](#text), but word boundaries are respected if the `String` has
to be broken up over multiple lines. Whitespace between words are reduced to a single
space.

    PP.words "a description long enough to wrap"
        |> PP.toStringWithOptions
            { PP.defaultOptions | maxColumns = 20 }

    a description long
    enough to wrap

A word wider than the whole budget still gets a line of its own — it is placed
rather than cut.

```geng
indent : Document -> Document
```

The contents of the [Document](#Document) is indented one level.

The indent is not just a prefix on the first line: the lines the contents wrap
onto are rows of their own, and open under the same indent.

    PP.words "a description long enough to wrap"
        |> PP.indent
        |> PP.toStringWithOptions
            { PP.defaultOptions | maxColumns = 20 }

        a description
        long enough to
        wrap

The indent counts against the budget, so the text above has 16 columns to work
with, not 20.

```geng
block : Array Document -> Document
```

This joins multiple [Documents](#Document) into one. If possible, everything
will be placed on a single line.

Under a column budget, each part is laid out against the columns the parts to
its left have already taken, so it breaks where the row actually runs out
rather than where it would have if it had started the line:

    PP.block
        [ PP.text "--flag "
        , PP.words "a description long enough to wrap"
        ]
        |> PP.indent
        |> PP.toStringWithOptions
            { PP.defaultOptions | maxColumns = 30 }

        --flag a description long
        enough to wrap

Only a part's first line is squeezed that way — it is the one continuing
somebody else's row. The lines it wraps onto are its own, and get the full
width and the surrounding indent.

```geng
verticalBlock : Array Document -> Document
```

Like [block](#block), but each [Document](#Document) is placed on a seperate line.

```geng
type Color
    = Black
    | Red
    | Green
    | Yellow
    | Blue
    | Magenta
    | Cyan
    | White
```

Supported text colors

- implicit instances: Eq Color, Ord Color, Inspect Color

```geng
color : Color -> Document -> Document
```

Colorize the text in the given [Document](#Document).

```geng
intenseColor : Color -> Document -> Document
```

Like [color](#color), but intensifies the given color.

```geng
stripColor : Document -> Document
```

This removes all colorized text in a [Document](#Document).

```geng
toString : Document -> String
```

Convert a [Document](#Document) into a `String` that's ready to be written
to the terminal.

```geng
type alias ToStringOptions =
    { maxColumns : Int, indentationSize : Int, newlineSeparator : String }
```

Different settings when converting a [Document](#Document) into `String`.

* `maxColumns` defines the maximum number of characters in a line. No rendered
  line is wider than this, indent included; see [words](#words) for how the
  text is broken to fit, and the module header for worked examples.
* `indentationSize` defines the number of spaces per indentation level.
* `newlineSeparator` defines the `String` used for representing newlines.

```geng
defaultOptions : ToStringOptions
```

A default set of options for converting [Document](#Document) into `String`.

`maxColumns` is the largest `Int` here, which is to say these options do
not wrap at all. Pass a real width to
[toStringWithOptions](#toStringWithOptions) to get wrapping — or let
`Argparse.Program` do it, which renders with the width of the terminal it is
talking to and 80 columns when there is no terminal.

```geng
toStringWithOptions : ToStringOptions -> Document -> String
```

Like [toString](#toString), but allows you to override the default options.
