## SemanticVersion  (compiler-common 0.1.0)

Builds for every target.

Semantic versions consist of three numbers, each having a specific
meaning. This module makes no attempt to enforce the semantic versioning
rules.

```geng
type alias SemanticVersion =
    { major : Int, minor : Int, patch : Int }
```

A semantic version has three numbers, separated by a period.

* `major` signifies API compatibility. Two version with different `major` numbers, are likely
incompatible.
* `minor` represents additions. `1.0.0` should be compatible with `1.1.0`, but not the other way around.
* `patch` represents bug fixes. `1.0.0` and `1.0.1` has the same API, but the latter might be more stable.

## Constructors

```geng
fromString : String -> Maybe SemanticVersion
```

Convert a `String` into a [SemanticVersion](#SemanticVersion).

```geng
jsonDecoder : Decoder SemanticVersion
```

Decode [SemanticVersion](#SemanticVersion) from JSON.

## Queries

```geng
compare : SemanticVersion -> SemanticVersion -> Order
```

Compare two [SemanticVersion](#SemanticVersion).

## Conversions

```geng
toString : SemanticVersion -> String
```

Turn a [SemanticVersion](#SemanticVersion) into a `String`.

```geng
toJson : SemanticVersion -> Value
```

Turn a [SemanticVersion](#SemanticVersion) into `Json`.
