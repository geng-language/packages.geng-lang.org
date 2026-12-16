## SemanticVersionRange  (compiler-common 0.1.0)

Builds for every target.

A module for working with ranges of semantic versions, like `1.0.0 <= v < 2.0.0`,
or `1.0.0 <= v` for a range with no upper bound.

```geng
type SemanticVersionRange
```

A range of `SemanticVersion` values between a lower value (inclusive) and an upper
value (exclusive), or from a lower value up with no upper bound.

A manifest's `geng` field may leave the upper bound off: a package written for
0.1.0 says `0.1.0 <= v` and is built by any later compiler, unless its author
knows a break is coming.

- derived: Eq SemanticVersionRange
- derived: Inspect SemanticVersionRange

```geng
example : SemanticVersionRange
```

An example range. More specifically, the range `1.0.0 <= v < 2.0.0`.

## Construction

```geng
of : SemanticVersion -> SemanticVersion -> Maybe SemanticVersionRange
```

Construct a [SemanticVersionRange](#SemanticVersionRange) between the two provided
`SemanticVersion`s. This function will return `Nothing` if the first value is greater
than the second.

```geng
atLeast : SemanticVersion -> SemanticVersionRange
```

Construct a [SemanticVersionRange](#SemanticVersionRange) holding the provided
`SemanticVersion` and every later one: `0.1.0 <= v`.

```geng
fromExact : SemanticVersion -> SemanticVersionRange
```

Construct a [SemanticVersionRange](#SemanticVersionRange) where the provided
`SemanticVersion` is the only contained value.

Using the function with the version `1.5.0` will return the range `1.5.0 <= v < 1.5.1`.

```geng
compatibleWith : SemanticVersion -> SemanticVersionRange
```

Construct a [SemanticVersionRange](#SemanticVersionRange) that is compatible with the
provided `SemanticVersion`, and other semantically compatible versions.

Using this function with the version `1.2.3` will return the range `1.2.0 <= v < 2.0.0`.

```geng
fromString : String -> Maybe SemanticVersionRange
```

Convert a `String` formatted like `1.0.0 <= v < 2.0.0`, or `1.0.0 <= v` for a
range with no upper bound, to a [SemanticVersionRange](#SemanticVersionRange).

```geng
jsonDecoder : Decoder SemanticVersionRange
```

JSON Decoder for a [SemanticVersionRange](#SemanticVersionRange).

## Query

```geng
lowerBound : SemanticVersionRange -> SemanticVersion
```

Returns the lowest `SemanticVersion` of a [SemanticVersionRange](#SemanticVersionRange).

```geng
upperBound : SemanticVersionRange -> Maybe SemanticVersion
```

Returns the lowest `SemanticVersion` which is higher than all other versions of the
[SemanticVersionRange](#SemanticVersionRange), or `Nothing` when the range has no upper
bound.

```geng
intersect : SemanticVersionRange -> SemanticVersionRange -> Maybe SemanticVersionRange
```

Construct a [SemanticVersionRange](#SemanticVersionRange) that forms the intersection
of the two provided values: the higher of the two lower bounds, and the lower of the
two upper bounds. `Nothing` when they share no version.

```geng
contains : SemanticVersion -> SemanticVersionRange -> Bool
```

Whether a version is in the range: at or above its lower bound and below its
upper bound, if it has one.

## Conversion

```geng
toString : SemanticVersionRange -> String
```

Create a `String` representation of a [SemanticVersionRange](#SemanticVersionRange).

```geng
toJson : SemanticVersionRange -> Value
```

Encode a [SemanticVersionRange](#SemanticVersionRange) as JSON.
