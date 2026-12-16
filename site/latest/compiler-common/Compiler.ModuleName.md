## Compiler.ModuleName  (compiler-common 0.1.0)

Builds for every target.

A module for working with Geng module names.

```geng
type ModuleName
```

A valid module name like `Module.Name`.

- derived: Eq ModuleName
- derived: Inspect ModuleName

## Conversions

```geng
fromString : String -> Maybe ModuleName
```

Construct a [ModuleName](#ModuleName) from a `String`. Will return `Nothing`
if the `String` doesn't represent a valid module name.

```geng
jsonDecoder : Decoder ModuleName
```

JSON Decoder for [ModuleName](#ModuleName).

## Conversions

```geng
toString : ModuleName -> String
```

`String` representation for [ModuleName](#ModuleName).

```geng
toJson : ModuleName -> Value
```

JSON Encoder for [ModuleName](#ModuleName).
