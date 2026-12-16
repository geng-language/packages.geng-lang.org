## Compiler.Parse.Operator  (compiler-common 0.1.0)

Builds for every target.

This module provides parsers for Geng operators.

```geng
parser : Parser Context Error String
```

Use this to parse operators.

    String.Parser.run parser Compiler.Parse.Context.empty source

```geng
type Error
    = BadDot
    | BadPipe
    | BadArrow
    | BadEquals
    | BadHasType
    | BadOperatorCharacter
```

The kind of errors that can happen while parsing operators.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.
