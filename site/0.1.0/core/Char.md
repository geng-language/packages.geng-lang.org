## Char  (core 0.1.0)

Builds for every target.

Functions for working with characters. Character literals are enclosed in
`'a'` pair of single quotes.


## Costs

A `Char` is its code point on every target: a number on JavaScript, a 32-bit
integer natively and an integer on the BEAM. Nothing in this module reads
memory beyond its argument, and every function costs O(1) per call. The
predicates test ASCII ranges only. The Unicode properties are used by
`String.trim`, `String.toUpper`, `String.toLower` and `inspect`, which read
`core`'s tables with one fixed-size binary search a character.

```geng
type Char
```

A `Char` is a single [unicode][u] character:

    'a'

    '0'

    'Z'

    '?'

    '"'

    'Σ'

    '🙈'

    '\t'

    '"'

    '\''

    '🙈' -- '🙈'

**Note 1:** You _cannot_ use single quotes around multiple characters like in
JavaScript. This is how we distinguish [`String`](String#String) and `Char`
values in syntax.

**Note 2:** You can use the unicode escapes from `\u{0000}` to `\u{10FFFF}` to
represent characters by their code point. You can also include the unicode
characters directly. Using the escapes can be better if you need one of the
many whitespace characters with different widths.

[u]: https://en.wikipedia.org/wiki/Unicode

- instance: Eq Char (Equal when the two code points are.)
- instance: Ord Char (Code point order.)

## ASCII Letters

```geng
isUpper : Char -> Bool
```

Detect upper case ASCII characters.

    isUpper 'A' == True

    isUpper 'B'
        == True
        ... isUpper 'Z'
        == True

    isUpper '0' == False

    isUpper 'a' == False

    isUpper '-' == False

    isUpper 'Σ' == False

It costs O(1).

```geng
isLower : Char -> Bool
```

Detect lower case ASCII characters.

    isLower 'a' == True

    isLower 'b'
        == True
        ... isLower 'z'
        == True

    isLower '0' == False

    isLower 'A' == False

    isLower '-' == False

    isLower 'π' == False

It costs O(1).

```geng
isAlpha : Char -> Bool
```

Detect upper case and lower case ASCII characters.

    isAlpha 'a' == True

    isAlpha 'b' == True

    isAlpha 'E' == True

    isAlpha 'Y' == True

    isAlpha '0' == False

    isAlpha '-' == False

    isAlpha 'π' == False

It costs O(1).

```geng
isAlphaNum : Char -> Bool
```

Detect upper case and lower case ASCII characters.

    isAlphaNum 'a' == True

    isAlphaNum 'b' == True

    isAlphaNum 'E' == True

    isAlphaNum 'Y' == True

    isAlphaNum '0' == True

    isAlphaNum '7' == True

    isAlphaNum '-' == False

    isAlphaNum 'π' == False

It costs O(1).

## Digits

```geng
isDigit : Char -> Bool
```

Detect digits `0123456789`

    isDigit '0' == True

    isDigit '1'
        == True
        ... isDigit '9'
        == True

    isDigit 'a' == False

    isDigit 'b' == False

    isDigit 'A' == False

It costs O(1).

```geng
isOctDigit : Char -> Bool
```

Detect octal digits `01234567`

    isOctDigit '0' == True

    isOctDigit '1'
        == True
        ... isOctDigit '7'
        == True

    isOctDigit '8' == False

    isOctDigit 'a' == False

    isOctDigit 'A' == False

It costs O(1).

```geng
isHexDigit : Char -> Bool
```

Detect hexadecimal digits `0123456789abcdefABCDEF`

It costs O(1).

## Unicode Code Points

```geng
toCode : Char -> Int
```

Convert to the corresponding Unicode [code point][cp].

[cp]: https://en.wikipedia.org/wiki/Code_point

    toCode 'A' == 65

    toCode 'B' == 66

    toCode '木' == 0x6728

    toCode '𝌆' == 0x0001D306

    toCode '😃' == 0x0001F603

A `Char` *is* its code point, so this is the identity on every backend and
is the primitive itself rather than a wrapper around one.

It costs O(1), being the identity on every target.

```geng
fromCode : Int -> Maybe Char
```

Convert a Unicode [code point][cp] to a character, when the number is one.

    fromCode 65 == Just 'A'

    fromCode 0x6728 == Just '木'

    fromCode 0x0001F603 == Just '😃'

    fromCode 0xD800 == Nothing

    fromCode 0x110000 == Nothing

    fromCode -1 == Nothing

A `Char` is a Unicode **scalar value**: a code point in `0 .. 0x10FFFF` that is
not one of the surrogates, `0xD800 .. 0xDFFF`. Those exist to encode the
characters above `0xFFFF` in UTF-16 and are not characters themselves, so
`fromCode` refuses them along with everything outside the range — which is why
this returns a [`Maybe`](Maybe#Maybe) rather than picking a character nobody
asked for.

[cp]: https://en.wikipedia.org/wiki/Code_point

It costs O(1).

- refinement: argument 1 is `code`
- refinement: the result `r`: Maybe.isJust r == ((0 <= code && code <= 0xD7FF) || (0xE000 <= code && code <= 0x10FFFF))

```geng
fromCodeProven : Int -> Char
```

The character of a code known to be a Unicode scalar value: what
`fromCode` answers `Just` of, with no `Maybe` to take apart.

    fromCodeProven 97 == 'a'

- refinement: argument 1 `code`: (0 <= code && code <= 0xD7FF) || (0xE000 <= code && code <= 0x10FFFF)

## Special Characters

```geng
replacementChar : Char
```

The replacement character, U+FFFD, which stands for a character that is
unknown or cannot be represented:

    Maybe.withDefault replacementChar (fromCode 0xD800) == '\u{FFFD}'

It costs O(1).
