## Compiler.Parse.Variable  (compiler-common 0.1.0)

Builds for every target.

This module provides parsers for Geng variables and identifiers.

```geng
lowerCase : Parser Context Error String
```

Use this to parse lowercase variable names. It will fail if the variable
is one of the reserved words.

    String.Parser.run lowerCase Compiler.Parse.Context.empty source

```geng
reservedWords : Set String
```

Words which successfully parses as variables, but which are reserved by the
language spec. This includes words like `if`, `when`, `import` etc.

```geng
upperCase : Parser Context Error String
```

Use this to parse uppercase variable names (like type constructors).

    String.Parser.run upperCase Compiler.Parse.Context.empty source

```geng
foreignUpper : Parser Context Error ForeignVar
```

Use this to parse foreign uppercase variables (like `Maybe.Just`).

    String.Parser.run foreignUpper Compiler.Parse.Context.empty source

```geng
foreignVar : Parser Context Error ForeignVar
```

Use this to parse foreign variables (like `List.map` or `Maybe.Just`).

    String.Parser.run foreignVar Compiler.Parse.Context.empty source

```geng
type ForeignVar
    = Unqualified String
    | Qualified { module_ : String, name : String }
```

The result of using a `foreign*` parser. Sometimes you will get an actual
foreign (qualified) var. Sometimes you just get an upper-case identifier.

- implicit instances: Eq ForeignVar, Ord ForeignVar, Inspect ForeignVar

```geng
foreignVarToString : ForeignVar -> String
```

Convert a foreign variable to its string representation.

## Keywords

```geng
keyword : String -> x -> Parser Context x {}
```

Parse a keyword, and require that the source does not simply continue into
a longer name: `type` in `typeOf` is not the keyword, and neither is `type` in
`typeé`, `typeｚ` or `type𝐚`.

`String.Parser.Advanced.keyword` ends a word at a letter or number in any
script, which is not what a Geng name is, since a name takes no digit above
ASCII. The predicate is not a parameter of that function, so this parser brings
its own, the same `isInner` that `lowerCase` and `upperCase` chomp with.

    String.Parser.run (keyword "type" Nope) Compiler.Parse.Context.empty source

- ownership: takes `expecting`
- ownership: may keep a value of type x twice

## Errors

```geng
type Error
    = InvalidCharacter
    | ExpectedDot
    | ReservedWord String
```

The kind of errors that can happen while parsing variables.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.
