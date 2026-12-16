## Compiler.Parse.Number  (compiler-common 0.1.0)

Builds for every target.

This module provides parsers for Geng numeric literals.

```geng
parser : Parser Context Error Outcome
```

Use this to parse numeric literals.

    String.Parser.run parser Compiler.Parse.Context.empty source

```geng
type Outcome
    = Integer { text : String }
    | FloatingPoint { val : Float, text : String }
    | Hex { text : String }
```

The `parser` tolerates different kind of numbers: integers, floats and hex-encoded integers.

**An integer literal is carried as the text it was written as, not as a
number**, and `Hex` the same. A host `Int` is a double here, so accumulating
digits into one would be wrong above `2^53` -- and wrong *silently*. Geng has
integers this parser cannot hold in any one type: no single type covers both
`Int64.minValue` and `UInt64.maxValue`. So the parser says what was *written*
and the frontend that knows the literal's type decides what number it is, as
the `FloatingPoint` case does with its `text`. A caller that needs a small number -- an operator's
precedence, a unicode escape -- reads it back with `String.toInt`.

- implicit instances: Eq Outcome, Ord Outcome, Inspect Outcome

```geng
type Error
    = NotANumber
    | LeadingZero
    | ExpectedInt
    | ExpectedHex
    | RetiredSuffix { annotation : String }
```

The kind of errors that can happen while parsing numbers.

`RetiredSuffix` is a suffix such as `42i64`, which Geng does not have; the
parser reads it so it can say what to write instead, `(42 : Int64)`. It carries
that annotation, written with the digits as they were. A letter after the
digits is refused anyway, so the suffix needs no rule to be an error.

- implicit instances: Eq Error, Ord Error, Inspect Error

```geng
errorToString : Error -> String
```

Returns a human-readable description of an `Error`.

## Specialized parsers

```geng
zeroOrHigher : Parser Context Error Outcome
```

Like `parser`, but does not support negative numbers.

```geng
hexParser : error -> Parser Context error Int
```

A parser that only parses hex-encoded integers, like `0xAB`.

This one answers a number, and it stays that way because its callers are the
bounded ones: a `\u{...}` escape is at most `0x10FFFF`. A hex *literal* goes
through [zeroOrHigher](#zeroOrHigher) and comes back as text, for the reason
[parser](#parser) gives.

- ownership: takes `err`
- ownership: may keep a value of type error twice

```geng
hexDigits : error -> Parser Context error String
```

The digits of a hex literal, as written.

- ownership: takes `err`
- ownership: may keep a value of type error twice
