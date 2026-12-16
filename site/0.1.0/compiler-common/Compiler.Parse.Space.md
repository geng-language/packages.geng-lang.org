## Compiler.Parse.Space  (compiler-common 0.1.0)

Builds for every target.

This module provides parsers for whitespace and comments in Geng code.

```geng
parser : Parser Context Error {}
```

Use this to parse whitespace and comments.
This will change `lineStart` and `comments` fields of `Context`.

    String.Parser.run parser Compiler.Parse.Context.empty source

```geng
type Error
    = ExpectedLineComment
    | ExpectedMultiLineOpen
    | ExpectedMultiLineClose
    | InvalidWhiteSpace
    | BidiControl Int
```

The kind of errors that can happen while parsing whitespace and comments.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.

## Direction controls

```geng
isBidiControl : Int -> Bool
```

The direction control `code` is, if it is one: U+202A to U+202E (LRE, RLE,
PDF, LRO, RLO) and U+2066 to U+2069 (LRI, RLI, FSI, PDI). Each changes the order
the text after it is displayed in, so a line can read differently from what the
compiler reads, and none may be written as itself in a literal or a comment.

```geng
firstBidiControl : String -> Maybe Int
```

The first direction control written in `text`, if there is one.

```geng
codePointName : Int -> String
```

`code` as `U+` and four upper-case hex digits.

## Indentation helpers

```geng
scopeIndentToLineStart : Parser Context e v -> Parser Context e v
```

This will set `Context.indent` to be `Context.lineStart` for the duration of
the provided parser.

```geng
scopeIndentToColumn : Parser Context e v -> Parser Context e v
```

This will set `Context.indent` to the current column for the duration of the
provided parser, so that what it reads past its first line must be to the right
of where it began: a `when` reads its branches under it, from the column of the
first.

- ownership: may keep a value of type e twice
- ownership: may keep a value of type v twice

```geng
checkIndent : Parser Context {} {}
```

Use this to check that the current indentation is valid. That is, the current
column has to be greater than `Context.indent`.

This allows you to stop parsing when the indentation level decreases.

```geng
checkStartOfLine : err -> Parser Context err {}
```

Check that we're at the start of a line

- ownership: takes `err`
- ownership: may keep a value of type err twice
