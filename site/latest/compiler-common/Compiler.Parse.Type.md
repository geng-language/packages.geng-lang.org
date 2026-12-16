## Compiler.Parse.Type  (compiler-common 0.1.0)

Builds for every target.

This module provides parsers for Geng type expressions.

```geng
expression : Parser Context Error Type
```

Use this to parse type expressions.

    String.Parser.run expression Compiler.Parse.Context.empty source

```geng
term : Parser Context Error Type
```

A type that needs no parentheses to be an argument: a name with no
arguments, a variable, a record or a parenthesized type.

```geng
annotation : Parser Context Error Annotation
```

Use this to parse an annotation: a type, optionally qualified by a
constraint context.

    String.Parser.run annotation Compiler.Parse.Context.empty source

A context has to be recognized before it can be parsed, because both of its
shapes are already something else. `Eq a` is a perfectly good type, and `(`
opens a parenthesized type as readily as a constraint list; the only thing that
separates them is the `=>` several tokens later. So the whole context is
`backtrackable`, and an annotation with no context costs one failed attempt
over a handful of tokens.

```geng
type Error
    = ExpectedChar Char
    | ExpectedString String
    | VariableError Error
    | ExpectedIndent
    | SpaceError Error
    | BadRefinement
    | RetiredMoved
```

The kind of errors that can happen while parsing types.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.
