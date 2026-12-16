## String  (core 0.1.0)

Builds for every target.

A built-in representation for efficient string manipulation. When it comes to strings,
there are two concepts worth knowing about:

* Code points: represents a unicode character, and is what a `Char` holds.
* Graphemes: represents a single visual glyph, like certain emojis or characters with
accents, and can be made of several code points.

How a string is stored is up to the platform, and nothing in this module depends on it.
Unless otherwise noted, all functions in this module deal with code points: a length is a
number of code points, and an index counts them.


## Costs

Each function below states its cost per call, n being the length of the string.
On JavaScript a `String` is V8's: an offset is a UTF-16 unit, a slice is O(1),
an append makes a rope, a cell of 32 bytes held until V8 flattens it, O(n) once,
the first time it is sliced or read by offset, and counting code points is a scan for surrogate pairs that
V8 answers at once on a string whose characters are all below U+0100. Natively
a `String` is UTF-8 bytes with no index: a slice is an O(1) view, counting code
points reads every byte once and the count is kept with the string, and passed
on to a slice of a string that is all ASCII and to an append of two counted
strings, a search finds the first byte with `memchr` and compares the rest
there (O(n·m) at worst, m being the length of what is searched for), and an
append writes in place into the room beside the latest string grown from a
buffer. On the BEAM a
`String` is a UTF-8 binary, or two parts with the front reversed once it has
been grown at its front: slicing a binary is O(1), slicing a two-part string
copies what it cuts, counting code points reads every byte, and an append
extends the latest binary in place. So the functions that take a code-point
index (`slice` and its family, `firstIndexOfFrom`) count the string at every
call, but natively on ASCII text, which is counted once, and [`popFirst`](#popFirst) and [`popLast`](#popLast) are the O(1) way
along a string on every target.

- `String`: Comparing two strings with `==` costs O(1) when their lengths (in
  UTF-16 units on JavaScript, in bytes elsewhere) differ and up to O(n) when
  they are the same, and `compare`, which `Dict`, `Set` and `Array.sort` call
  at every step, costs their common prefix natively and on the BEAM, and on
  JavaScript up to both strings' whole length whenever they differ and either
  has a character above U+00FF.

```geng
type String
```

A `String` is a chunk of text. `String` literals are enclosed in `"double quotes"`.

    "Hello!"

    "How are you?"

    "🙈🙉🙊"

    -- strings with escape characters
    "this\n\t\"that\""

    "🙈🙉🙊" -- "🙈🙉🙊"

    -- multiline strings
    """Triple double quotes let you
    create "multiline strings" which
    can have unescaped quotes and newlines.
    """

A `String` can represent any sequence of [unicode characters][u]. You can use
the unicode escapes from `\u{0000}` to `\u{10FFFF}` to represent characters
by their code point. You can also include the unicode characters directly.
Using the escapes can be better if you need one of the many whitespace
characters with different widths.

[u]: https://en.wikipedia.org/wiki/Unicode

**Note:** JavaScript lets you use double quotes and single quotes interchangably.
This is not true in Geng. You must use double quotes for a `String`, and you must
use single quotes for a [`Char`](Char#Char).

- instance: Appendable String (`a ++ b` is `a` followed by `b`.)
- instance: Eq String (Equal when the two hold the same characters.)
- instance: Ord String (Code point order, character by character, with a prefix less than the
longer string. This is the order of the strings' UTF-8 bytes too.)

```geng
isEmpty : String -> Bool
```

Determine if a string is empty.

    isEmpty "" == True

    isEmpty "the world" == False

It costs O(1).

```geng
count : String -> Int
```

Count the number of characters in a string.

    count "innumerable" == 11

    count "" == 0

It costs O(n) on every target, except that JavaScript answers at once for a
string whose characters are all below U+0100.

```geng
reverse : String -> String
```

Reverse a string.

    reverse "stressed" == "desserts"

It costs O(n), turning the string into an array of characters and back.

```geng
repeat : Int -> String -> String
```

Repeat a string _n_ times.

    repeat 3 "ha" == "hahaha"

It costs O(r) in the length r of the result, which it builds by doubling the
piece, so n copies take O(log n) appends.

```geng
replace : String -> String -> String -> String
```

Replace all occurrences of some substring.

    replace "." "-" "Json.Decode.succeed" == "Json-Decode-succeed"

    replace "," "/" "a,b,c,d,e" == "a/b/c/d/e"

**Note:** If you need more advanced replacements, check out the
[`String.Parser`](String.Parser) module.

It costs O(n) in the length of the string plus the length of the result, a
[`split`](#split) followed by a [`join`](#join) (natively O(n·m) at worst, m
being the length of the string replaced).

## Building and Splitting

```geng
prepend : String -> String -> String
```

Combine two strings. You can also use [the `(++)` operator](Basics#++)
to do this.

    prepend "butter" "fly" == "butterfly"

It costs O(1) on JavaScript, which makes a rope; natively and on the BEAM it
writes one string into the room beside the other when that one is the latest
string grown from its buffer, costing the string it writes, and otherwise
copies both, so `acc ++ piece` and `piece ++ acc` in a loop are linear but
appending twice onto one version copies it the second time.

```geng
append : String -> String -> String
```

Append one string onto another. This is the same operation as [prepend](#prepend),
but with the arguments reversed.
    
    append "butter" "fly" == "flybutter"

It costs what [`prepend`](#prepend) costs, being `prepend` with its arguments
reversed.

```geng
split : String -> String -> Array String
```

Split a string using a given separator. If the seperator doesn't appear,
you will get an array containing the original string.

    split "," "" == [""]
    
    split "," "cat" == ["cat"]
    
    split "," "cat,dog,cow" == [ "cat", "dog", "cow" ]
    
    split "/" "home/evan/Desktop/" == [ "home", "evan", "Desktop", "" ]

It costs O(n) in the length of the string: the host's `split` on JavaScript,
`binary:split` on the BEAM, and natively a search, O(n·m) at worst, m
being the length of the separator.

With a separator, the result is never empty, so its first and last pieces
are always there. An empty
separator gives a piece per character, none for an empty string.

- refinement: argument 1 is `sep`
- refinement: the result `r`: 1 <= Array.length r || String.count sep == 0

```geng
join : String -> Array String -> String
```

Put many strings together with a given separator.

    join "a" [ "H", "w", "ii", "n" ] == "Hawaiian"

    join " " [ "cat", "dog", "cow" ] == "cat dog cow"

    join "/" [ "home", "evan", "Desktop" ] == "home/evan/Desktop"

It costs O(n) in the length of the result. Natively and on the BEAM it sums
the pieces' lengths and copies each piece once into a string of that size; on
JavaScript it writes runs of short pieces flat and puts a piece of 64
characters or more onto a rope as it is, so `join "" [ acc, piece ]` in a loop
is linear there too.

```geng
words : String -> Array String
```

Break a string into words, splitting on chunks of whitespace.

    words "How are \t you? \n Good?" == [ "How", "are", "you?", "Good?" ]

A string with no words in it — empty, or nothing but whitespace — has no words
in it: `words "" == []`.

Whitespace here is Unicode's `White_Space` property at the version
[`Geng.unicodeVersion`](Geng#unicodeVersion) names, and not the host's idea of it.

It costs O(n), one whitespace lookup a character.

```geng
lines : String -> Array String
```

Break a string into lines, splitting on newlines.

    lines "How are you?\nGood?" == [ "How are you?", "Good?" ]

It costs O(n), a few passes over the string.

## Get Substrings

```geng
slice : Int -> Int -> String -> String
```

Take a substring given a start and end index. Negative indexes
are taken starting from the _end_ of the array.

    slice 7 9 "snakes on a plane!" == "on"

    slice 0 6 "snakes on a plane!" == "snakes"

    slice 0 -7 "snakes on a plane!" == "snakes on a"

    slice -6 -1 "snakes on a plane!" == "plane"

It costs O(n) at every call: it counts the string and, on any text that is not
ASCII, walks from the start to the index (natively ASCII text is counted once,
and slicing it costs O(1) after; on JavaScript it counts a string whose
characters are all below U+0100 at once, and walks only on text with a
character above U+FFFF); to walk along a string, use [`popFirst`](#popFirst),
which costs O(1).

```geng
takeFirst : Int -> String -> String
```

Make a new string using the first _n_ characters. If _n_ is larger than
the length of the string, then the string is returned as is.

    takeFirst 2 "Mulder" == "Mu"

    takeFirst 8 "Mulder" == "Mulder"

It is [`slice`](#slice) and costs the same, the whole string's length at every
call on text that is not ASCII however few characters it takes; to take characters one at a time, use
[`popFirst`](#popFirst), which costs O(1).

```geng
takeLast : Int -> String -> String
```

Make a new string using the last _n_ characters. If _n_ is larger than
the length of the string, then the string is returned as is.

    takeLast 2 "Scully" == "ly"

    takeLast 8 "Scully" == "Scully"

It is [`slice`](#slice) and costs the same, the whole string's length at every
call on text that is not ASCII however few characters it takes; to take characters one at a time from the
end, use [`popLast`](#popLast), which costs O(1).

```geng
dropFirst : Int -> String -> String
```

Drop the first _n_ characters.

    dropFirst 2 "The Lone Gunmen" == "e Lone Gunmen"

It is [`slice`](#slice) and costs the same, the whole string's length at every
call on text that is not ASCII, so `dropFirst 1` in a loop is quadratic; use [`popFirst`](#popFirst),
which costs O(1).

```geng
dropLast : Int -> String -> String
```

Drop the last _n_ characters.

    dropLast 2 "Cigarette Smoking Man" == "Cigarette Smoking M"

It is [`slice`](#slice) and costs the same, the whole string's length at every
call on text that is not ASCII, so `dropLast 1` in a loop is quadratic; use [`popLast`](#popLast), which
costs O(1).

## Check for Substrings

```geng
contains : String -> String -> Bool
```

See if the second string contains the first one.

    contains "the" "theory" == True

    contains "hat" "theory" == False

    contains "THE" "theory" == False

It costs O(n), one search from the start (natively O(n·m) at worst, m being the length of the first string).

```geng
startsWith : String -> String -> Bool
```

See if the second string starts with the first one.

    startsWith "the" "theory" == True

    startsWith "ory" "theory" == False

It costs O(m) in the length m of the first string, which it compares with the
slice of the second that has the same width.

```geng
endsWith : String -> String -> Bool
```

See if the second string ends with the first one.

    endsWith "the" "theory" == False

    endsWith "ory" "theory" == True

It costs O(m) in the length m of the first string, which it compares with the
slice of the second that has the same width.

```geng
firstIndexOf : String -> String -> Maybe Int
```

Find the index of the first string within the second one, if it's there.

    firstIndexOf "the" "theory" == Just 0

    firstIndexOf "ory" "theory" == Just 3

    firstIndexOf "a" "theory" == Nothing

The index is a **codepoint** index, so it can be handed straight to
[slice](#slice), [takeFirst](#takeFirst) and [dropFirst](#dropFirst), which take
one:

    theory = "\u{1D11E}ory"

    firstIndexOf "ory" theory == Just 1

    slice 1 4 theory == "ory"

It costs O(n) at worst: a search up to the first match (natively O(n·m) at
worst, m being the length of the first string), then a count of the code points
before the match, which on JavaScript may run to the end of any text with a
character above U+00FF.

- refinement: argument 2 is `string`
- refinement: the result, each element `i`: 0 <= i && i <= String.count string

```geng
firstIndexOfFrom : Int -> String -> String -> Maybe Int
```

Find the index of the first string within the second one, starting the
search at the given index, if it's there.

    firstIndexOfFrom 4 "and" "try\u{1F60E}and try and again" == Just 12

    firstIndexOfFrom 0 "and" "try\u{1F60E}and try and again" == Just 4

A start below 0 searches from 0, and one past the end finds nothing. Both
indices are codepoint indices, as in [firstIndexOf](#firstIndexOf), which is
`firstIndexOfFrom 0`.

It costs O(n) at every call wherever the search starts, because it counts the
string, walks to the start on text that is not ASCII (on JavaScript, text with
a character above U+FFFF) and counts code points from the beginning up to the
match; on JavaScript a string whose characters are all below U+0100 costs only
the search. To find every match, use [`indices`](#indices), which takes one
pass.

- refinement: argument 3 is `string`
- refinement: the result, each element `i`: 0 <= i && i <= String.count string

```geng
lastIndexOf : String -> String -> Maybe Int
```

Find the last index of the first string within the second one, if it's there.

    lastIndexOf "abra" "abracadabra" == Just 7

    lastIndexOf "barb" "abracadabra" == Nothing

A codepoint index, as in [firstIndexOf](#firstIndexOf).

It costs O(n): a search back from the end natively and on JavaScript, a search
forward from the start that keeps the last match on the BEAM, then a count of
the code points before the match.

- refinement: argument 2 is `string`
- refinement: the result, each element `i`: 0 <= i && i <= String.count string

```geng
indices : String -> String -> Array Int
```

Get all of the indices for a substring in another string.

    indices "i" "Mississippi" == [ 1, 4, 7, 10 ]

    indices "ss" "Mississippi" == [ 2, 5 ]

    indices "needle" "haystack" == []

Codepoint indices, as in [firstIndexOf](#firstIndexOf).

It costs O(n) however many matches it finds, one search and one count of code
points from each match to the next (natively the search is O(n·m) at worst, m
being the length of the first string).

## Int Conversions

```geng
toInt : String -> Maybe Int
```

Try to convert a string into an int, failing on improperly formatted strings.

    String.toInt "123" == Just 123

    String.toInt "-42" == Just -42

    String.toInt "3.1" == Nothing

    String.toInt "31a" == Nothing

If you are extracting a number from some raw user input, you will typically
want to use [`Maybe.withDefault`](Maybe#withDefault) to handle bad data:

    Maybe.withDefault 0 (String.toInt "42") == 42

    Maybe.withDefault 0 (String.toInt "ab") == 0

It costs O(n).

```geng
fromInt : Int -> String
```

Convert an `Int` to a `String`.

    String.fromInt 123 == "123"

    String.fromInt -42 == "-42"

Check out [`inspect`](Inspect#Inspect) to convert any value that has an
`Inspect` instance to a string for debugging purposes.

It costs O(1), since the result is at most eleven characters.

## Sized Integer Conversions

The three sized integer types `Int64`, `UInt32` and `UInt64` render their
decimal digits here rather than through [fromInt](#fromInt), because none of
them fits in an `Int`: a `UInt32` runs to `4294967295` and the two 64-bit widths
run far past that. These are the digits [Inspect](Inspect#Inspect) writes in
`(42 : Int64)`, and what a program that wants the digits without the annotation
calls directly.

```geng
fromInt64 : Int64 -> String
```

Convert an `Int64` to a `String`.

    String.fromInt64 (9223372036854775807 : Int64) == "9223372036854775807"

    String.fromInt64 (-42 : Int64) == "-42"

It costs O(1): at most twenty digits by repeated division, each division a
`BigInt` division on JavaScript.

```geng
fromUInt32 : UInt32 -> String
```

Convert a `UInt32` to a `String`.

    String.fromUInt32 (4294967295 : UInt32) == "4294967295"

It costs O(1), at most ten digits by repeated division.

```geng
fromUInt64 : UInt64 -> String
```

Convert a `UInt64` to a `String`.

    String.fromUInt64 (18446744073709551615 : UInt64) == "18446744073709551615"

It costs O(1): at most twenty digits by repeated division, each division a
`BigInt` division on JavaScript.

## Float Conversions

```geng
toFloat : String -> Maybe Float
```

Try to convert a string into a float, failing on improperly formatted strings.

    String.toFloat "123" == Just 123.0

    String.toFloat "-42" == Just -42.0

    String.toFloat "3.1" == Just 3.1

    String.toFloat "31a" == Nothing

If you are extracting a number from some raw user input, you will typically
want to use [`Maybe.withDefault`](Maybe#withDefault) to handle bad data:

    Maybe.withDefault 0 (String.toFloat "42.5") == 42.5

    Maybe.withDefault 0 (String.toFloat "cats") == 0

It reads everything [`fromFloat`](#fromFloat) writes, `"NaN"`, `"Infinity"` and
`"-Infinity"` included, so `toFloat (fromFloat x)` gives back `x` for every
`Float` but the sign of `-0.0`.

It costs O(n): it checks the string, then hands it to the host's decimal reader
(natively `strtod` on a copy of the string, or one division for a decimal
of at most 15 digits and no exponent).

```geng
fromFloat : Float -> String
```

Convert a `Float` to a `String`.

    String.fromFloat 123 == "123.0"

    String.fromFloat -42 == "-42.0"

    String.fromFloat 3.9 == "3.9"

    String.fromFloat 1.0e21 == "1.0e21"

The result is the **shortest decimal that reads back as the same `Float`**, laid
out this way: always at least one digit on
each side of the point, and scientific notation — written `1.0e21`, with no `+`
— when the decimal exponent is below -6 or above 20. A `Float` therefore always
looks like one, which `String.fromInt` of the same number does not.

`nan`, the infinities and the sign of `-0.0` are the one place this differs from
[`inspect`](Inspect#Inspect), and deliberately: what `fromFloat` writes has
to be what [`toFloat`](#toFloat) reads, and `inspect` answers to a format instead.

It costs O(1); the shortest digits come from the host on JavaScript and from
Ryu, written in Geng, elsewhere.

```geng
fromFloat32 : Float32 -> String
```

Convert a `Float32` to a `String`.

    String.fromFloat32 (1.5 : Float32) == "1.5"

    String.fromFloat32 (0.1 : Float32) == "0.1"

[`fromFloat`](#fromFloat) at the other width, and the same layout over the
same thresholds -- what differs is the digits, which are the shortest that read
back **as a single**. That is not the same set as the double's and the second
line above is why: `(0.1 : Float32)` is not the `Float` `0.1`, it is the binary32 nearest
it, and widening that to a `Float` and printing it gives
`"0.10000000149011612"`. Both strings name the same `Float32`; this one is the
shortest that does.

There is no `toFloat32` for this to be the inverse of, and the pair that looks
like one -- [`toFloat`](#toFloat) and then
[`Float32.fromFloat`](Float32#fromFloat) -- **is not always its inverse**. That
pair rounds twice, decimal to a `Float` and `Float` to a `Float32`, and what
this function writes is the shortest decimal that rounds **once** onto the value,
which is what a `strtof` does. The two disagree at exactly one `Float32` in the
whole 2^32 -- `7.038531e-26`, at either sign -- where the round trip lands on
the neighbour instead.

It costs O(1), with the shortest digits from Ryu, written in Geng, on every
target.

## Char Conversions

```geng
fromChar : Char -> String
```

Create a string from a given character.

    fromChar 'a' == "a"

It costs O(1).

```geng
pushFirst : Char -> String -> String
```

Add a character to the beginning of a string.

    pushFirst 'T' "he truth is out there" == "The truth is out there"

It costs O(1) on JavaScript; natively and on the BEAM it writes in place onto a
string that is the latest grown at its front and otherwise copies the string
once, so pushing in a loop is linear but pushing twice onto one version copies
it.

```geng
pushLast : Char -> String -> String
```

Add a character to the end of a string.

    pushLast 'T' "he truth is out there" == "he truth is out thereT"

It costs O(1) on JavaScript; natively and on the BEAM it writes in place onto a
string that is the latest grown at its end and otherwise copies the string
once, so pushing in a loop is linear but pushing twice onto one version copies
it.

```geng
popFirst : String -> Maybe { first : Char, rest : String }
```

Split a non-empty string into its first character and its remaining characters. This lets you
pattern match on strings exactly as you would with arrays.

    popFirst "abc" == Just { first = 'a', rest = "bc" }

    popFirst "" == Nothing

It costs O(1), except that the first pop off a string built by appends flattens
it once, O(n), on JavaScript (a rope) and on the BEAM (a string grown at its
front), so walking along a string by `popFirst` costs O(n) in all on every
target.

- refinement: argument 1 is `string`
- refinement: the result `r`: Maybe.isJust r == (String.count string > 0)

```geng
popLast : String -> Maybe { last : Char, rest : String }
```

Split a non-empty string into its last character and its remaining characters. This lets you
pattern match on strings exactly as you would with arrays.

    popLast "abc" == Just { last = 'c', rest = "ab" }
    popLast "hi 🙂" == Just { last = '🙂', rest = "hi " }

    popLast "" == Nothing

It costs O(1), except that the first pop off a string built by appends flattens
it once, O(n), on JavaScript (a rope) and on the BEAM (a string grown at its
front), so walking back along a string by `popLast` costs O(n) in all on every
target.

- refinement: argument 1 is `string`
- refinement: the result `r`: Maybe.isJust r == (String.count string > 0)

## Array Conversions

```geng
toArray : String -> Array Char
```

Convert a string to an array of characters.

    toArray "abc" == [ 'a', 'b', 'c' ]

    toArray "🙈🙉🙊" == [ '🙈', '🙉', '🙊' ]

It costs O(n).

```geng
fromArray : Array Char -> String
```

Convert an array of characters into a String.
    
    fromArray [ 'a', 'b', 'c' ] == "abc"

    fromArray [ '🙈', '🙉', '🙊' ] == "🙈🙉🙊"

It costs O(n) in the length of the array.

## Formatting

Cosmetic operations such as padding with extra characters or trimming whitespace.

```geng
toUpper : String -> String
```

Convert a string to all upper case. Useful for case-insensitive comparisons
and VIRTUAL YELLING.

    toUpper "skinner" == "SKINNER"

    toUpper "stra\u{00DF}e" == "STRASSE"

Full, non-locale case mapping at the version
[`Geng.unicodeVersion`](Geng#unicodeVersion) names: a character may uppercase to more
than one character, as `\u{00DF}` does, so the result is not always as long as
the argument. It is not the host's mapping, and it is the same mapping on every
backend.

The *conditional* mappings are not applied, because they depend on a locale or
on the surrounding text and `core` has no notion of either. The one that is
visible in practice is final sigma: `toLower "\u{039F}\u{0394}\u{039F}\u{03A3}"`
is `"\u{03BF}\u{03B4}\u{03BF}\u{03C3}"` here, with an ordinary sigma at the
end rather than `\u{03C2}`.

It costs O(n), one table lookup a character.

```geng
toLower : String -> String
```

Convert a string to all lower case. Useful for case-insensitive comparisons.

    toLower "X-FILES" == "x-files"

It costs O(n), one table lookup a character.

```geng
pad : Int -> Char -> String -> String
```

Pad a string on both sides until it has a given length.

    pad 5 ' ' "1" == "  1  "

    pad 5 ' ' "11" == "  11 "

    pad 5 ' ' "121" == " 121 "

It costs O(n) in the length of the string plus the padding, and counts the
string first (at once on JavaScript for a string whose characters are all below
U+0100).

```geng
padLeft : Int -> Char -> String -> String
```

Pad a string on the left until it has a given length.

    padLeft 5 '.' "1" == "....1"

    padLeft 5 '.' "11" == "...11"

    padLeft 5 '.' "121" == "..121"

It costs O(n) in the length of the string plus the padding, and counts the
string first (at once on JavaScript for a string whose characters are all below
U+0100).

```geng
padRight : Int -> Char -> String -> String
```

Pad a string on the right until it has a given length.

    padRight 5 '.' "1" == "1...."

    padRight 5 '.' "11" == "11..."

    padRight 5 '.' "121" == "121.."

It costs O(n) in the length of the string plus the padding, and counts the
string first (at once on JavaScript for a string whose characters are all below
U+0100).

```geng
trim : String -> String
```

Get rid of whitespace on both sides of a string.

    trim "  hats  \n" == "hats"

Whitespace is Unicode's `White_Space` property at the version
[`Geng.unicodeVersion`](Geng#unicodeVersion) names — 25 codepoints, and the same 25 on
every backend. It is *not* the host's: ECMAScript trims U+FEFF, which is not
`White_Space`, and does not trim U+0085, which is.

It costs O(w) in the w characters of whitespace it removes, one
[`popFirst`](#popFirst) or [`popLast`](#popLast) each, plus the one-time
flattening those cost on a string built by appends.

```geng
trimLeft : String -> String
```

Get rid of whitespace on the left of a string.

    trimLeft "  hats  \n" == "hats  \n"

It costs O(w) in the w characters of whitespace it removes, one
[`popFirst`](#popFirst) each, plus the one-time flattening that costs on a
string built by appends.

```geng
trimRight : String -> String
```

Get rid of whitespace on the right of a string.

    trimRight "  hats  \n" == "  hats"

It costs O(w) in the w characters of whitespace it removes, one
[`popLast`](#popLast) each, plus the one-time flattening that costs on a string
built by appends.

## Higher-Order Functions

```geng
map : (Char -> Char) -> String -> String
```

Transform every character in a string

    map
        (\c ->
            if c == '/' then
                '.'

            else
                c
        )
        "a/b/c"
        == "a.b.c"

It costs O(n), one call of the function a character.

- ownership: keeps `fn` after it returns
- ownership: may call `fn` more than once

```geng
keepIf : (Char -> Bool) -> String -> String
```

Keep only the characters that pass the test.

    keepIf isDigit "R2-D2" == "22"

It costs O(n), one call of the test a character.

- ownership: keeps `isGood` after it returns
- ownership: may call `isGood` more than once

```geng
foldl : (Char -> b -> b) -> b -> String -> b
```

Reduce a string from the beginning.

    foldl cons "" "time" == "emit"

It costs O(n), one call of the function a character.

- ownership: keeps `step` after it returns
- ownership: may call `step` more than once

```geng
foldr : (Char -> b -> b) -> b -> String -> b
```

Reduce a string from the end.

    foldr cons "" "time" == "time"

It costs O(n), one call of the function a character; on the BEAM it first makes
a list of every character.

- ownership: keeps `step` after it returns
- ownership: may call `step` more than once

```geng
any : (Char -> Bool) -> String -> Bool
```

Determine whether _any_ characters pass the test.

    any isDigit "90210" == True

    any isDigit "R2-D2" == True

    any isDigit "heart" == False

    any isDigit "" == False

It costs O(k), k being the number of characters up to the first that passes the
test, so O(n) when none does.

- ownership: may call `isGood` more than once

```geng
all : (Char -> Bool) -> String -> Bool
```

Determine whether _all_ characters pass the test.

    all isDigit "90210" == True

    all isDigit "R2-D2" == False

    all isDigit "heart" == False

    all isDigit "" = True

It costs O(k), k being the number of characters up to the first that fails the
test, so O(n) when every one passes.

- ownership: may call `isGood` more than once

## Graphemes

A grapheme cluster is what a reader calls a character and what a cursor moves
over: `e` with a combining acute, a flag written as two regional indicators, a
family emoji joined by zero-width joiners, a Hangul syllable spelled as three
jamo. It is a sequence of code points, and the boundaries between clusters are
[UAX #29][uax29]'s extended grapheme cluster boundaries at the Unicode version
[Geng.unicodeVersion](Geng#unicodeVersion) names.

There is no `foldrGraphemes`. Four of UAX #29's rules are about what came
*before* the boundary being judged, so a right-to-left walk is a different
algorithm rather than a mirror of the left-to-right one, and `foldr (::) []` of
the graphemes is the same answer as reversing what this gives.

[uax29]: https://www.unicode.org/reports/tr29/

```geng
graphemes : String -> Array String
```

Break a string into its grapheme clusters — what a reader would call its
characters.

    graphemes "añb" == [ "a", "ñ", "b" ]

    -- "ñ" written as n plus a combining tilde is still one grapheme
    graphemes "an\u{0303}b" == [ "a", "n\u{0303}", "b" ]

    -- a flag is two regional indicators, and one grapheme
    graphemes "\u{1F1F3}\u{1F1F4}" == [ "\u{1F1F3}\u{1F1F4}" ]

This is [count](#count)'s other answer: `count` says how many code points a
string holds and this says how many characters it shows.

It costs O(n), one segmentation step a code point.

```geng
graphemeLength : String -> Int
```

How many grapheme clusters a string holds.

    graphemeLength "an\u{0303}b" == 3

    count "an\u{0303}b" == 4

It costs O(n), one segmentation step a code point.

```geng
foldlGraphemes : (String -> b -> b) -> b -> String -> b
```

Reduce a string one grapheme cluster at a time, from the start.

    foldlGraphemes (\g acc -> acc ++ "|" ++ g) "" "an\u{0303}b"
        == "|a|n\u{0303}|b"

It costs O(n), one segmentation step a code point and one call of the function
a cluster.

- ownership: keeps `fn` after it returns
- ownership: may call `fn` more than once
- ownership: takes `initial`
