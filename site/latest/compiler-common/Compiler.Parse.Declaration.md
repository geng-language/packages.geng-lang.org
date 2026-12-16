## Compiler.Parse.Declaration  (compiler-common 0.1.0)

Builds for every target.

This module provides parsers for Geng declarations (values, types, etc.).

```geng
type alias Declaration =
    { docs : Maybe (Located String), start : Position, value : DeclarationValue }
```

A `Declaration` is a top-level definition in a module. Like type- or
function definitions. Each declaration can have a documentation comment.

```geng
type DeclarationValue
    = Alias Alias
    | Union Union
    | Value Value
    | Class Class
    | Instance Instance
    | Prim Prim
    | Extern Extern
```

The actual declaration, without documentation comment.

- implicit instances: Eq DeclarationValue, Ord DeclarationValue, Inspect DeclarationValue

```geng
parser : Parser Context Error Declaration
```

Use this to parse declarations.

    String.Parser.run parser Compiler.Parse.Context.empty source

```geng
docParser : (String -> err) -> Parser Context err (Maybe (Located String))
```

Use this to parse documentation comments.

    String.Parser.run (docParser ExpectedKeyword) Compiler.Parse.Context.empty source

- ownership: keeps `toErr` after it returns
- ownership: may call `toErr` more than once
- ownership: may keep a value of type err twice

```geng
type Error
    = ExpectedKeyword String
    | ExpectedChar Char
    | VariableError Error
    | TypeError Error
    | ExprError Error
    | StringError Error
    | SpaceError Error
    | IndentationError
    | ExpectedColumnOne
    | UnknownAttribute String
    | AttributeNotOnCustomType
    | InlineNotOnValue
    | MeasureNotOnValue
    | CandidateNotOnValue
    | AttributeNeedsFreshLine
    | AttributeAfterExtern String
    | CapabilityWithoutAnnotation
    | InstanceMethodHasSignature String
```

The kind of errors that can happen while parsing declarations.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.
