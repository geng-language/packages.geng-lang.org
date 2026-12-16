## Compiler.Parse.String  (compiler-common 0.1.0)

Builds for every target.

This module provides parsers for Geng string and character literals.

```geng
char : Parser Context Error Char
```

Use this to parse character literals.

    String.Parser.run char Compiler.Parse.Context.empty source

```geng
string : Parser Context Error String
```

Use this to parse string literals.

    String.Parser.run string Compiler.Parse.Context.empty source

```geng
type Error
    = ExpectedQuote
    | ExpectedChar
    | ExpectedEscapeChar String
    | ExpectedUnicodeOpening
    | ExpectedValidUnicode
    | ExpectedUnicodeClosing
    | ExpectedNewline
    | MisalignedMultiQuotes
    | BidiControl Int
```

The kind of errors that can happen while parsing characters and strings.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.
