## Compiler.Parse.Expression  (compiler-common 0.1.0)

Builds for every target.

This module provides parsers for Geng expressions.

```geng
parser : Parser Context Error Expression
```

Use this to parse expressions.

    String.Parser.run parser Compiler.Parse.Context.empty source

```geng
type Error
    = ExpectedChar Char
    | ExpectedKeyword String
    | VariableError Error
    | NumberError Error
    | StringError Error
    | PatternError Error
    | TypeError Error
    | WildcardAttempt
    | ExpectedLowerVariable Expression
    | NameMismatch { first : String, second : String }
    | DefinitionNotUnderAnnotation String
    | IndentError
    | BadOperator String
    | InvalidOperatorChar
    | SpaceError Error
    | OperatorError Error
    | InternalError
```

The kind of errors that can happen while parsing expressions.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.

```geng
letDefNamedParser : Parser Context Error (Located DefineRecord)
```

Use this to parse named let definitions.

    String.Parser.run letDefNamedParser Compiler.Parse.Context.empty source

```geng
defArgsAndBodyParser : Parser Context Error { args : Array Pattern, body : Expression }
```

The arguments and body of a named definition whose name has been read, up to
the end of the body: an extern declaration's Geng body.
