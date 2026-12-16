## Compiler.Parse.Pattern  (compiler-common 0.1.0)

Builds for every target.

This module provides parsers for Geng patterns.

```geng
parser : Parser Context Error Pattern
```

Use this to parse patterns.

    String.Parser.run parser Compiler.Parse.Context.empty source

```geng
parserNoAlias : Parser Context Error Pattern
```

A pattern with no `as` suffix: a function's argument, where `x as y` is
refused unless it is parenthesized.

```geng
topLevelParser : Parser Context Error Pattern
```

Use this parser when you know that you're expecting exactly one pattern, as opposed
to _one or more_ patterns. As an example: this parser will treat `MyCtor one` as one pattern,
not two.

```geng
type Error
    = ExpectedChar Char
    | ExpectedKeyword String
    | VariableError Error
    | NumberError Error
    | FloatNotSupported
    | StringError Error
    | SpaceError Error
```

The kind of errors that can happen while parsing patterns.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.
