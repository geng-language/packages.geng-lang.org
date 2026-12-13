## Unicode.Grapheme  (core 7.4.2)

Builds for every target.

UAX #29's extended grapheme cluster boundaries, one character at a time.

A grapheme cluster is what a reader calls a character: `e` followed by a
combining acute is one, a family emoji joined by zero-width joiners is one, and
a Hangul syllable written as three jamo is one. `String.graphemes` is the
function over a whole string; this is the rule set under it, for a program
whose text arrives a piece at a time — a terminal reading a pty, a parser
reading a stream — and that must carry where it was from one piece to the
next. The rules are the ones at the Unicode version
[`Unicode.version`](Unicode#version) names, the same as `String`'s.

    clusters : String -> Int
    clusters string =
        String.foldl
            (\c acc ->
                let
                    state =
                        Unicode.Grapheme.step c acc.state
                in
                { state = state
                , count =
                    if Unicode.Grapheme.isBoundary state then
                        acc.count + 1

                    else
                        acc.count
                }
            )
            { state = Unicode.Grapheme.start, count = 0 }
            string
            |> .count

**Left to right, and that is not a detail.** Four of the rules — GB9c, GB11,
GB12 and GB13 — are about what came _before_ the pair being judged, and a
right-to-left walk would have to be a different algorithm rather than a mirror
of this one. So there is no backwards `step`.

## Costs

`step` is O(1): an ASCII character is answered without a table, and any other
reads one table by a binary search of fixed size. A `State` is an `Int` and
nothing is allocated. Costs are per call.

```geng
type State
```

Where a walk is: what it has seen of the characters before the next one,
and whether there was a boundary before the last one.

A boundary is not a function of two characters. A flag is two regional
indicators and a third starts another; an emoji joined by a zero-width joiner
joins the emoji after it; a Devanagari consonant joins one after a virama and
any marks. So a `State` remembers what those rules need.

```geng
start : State
```

Before the first character. GB1 says a cluster begins there, so `step`
answers a boundary before the first character of a text, and the caller starts
a cluster rather than special-casing it.

    isBoundary start == False

```geng
step : Char -> State -> State
```

The walk after one more character.

    isBoundary (step 'a' start) == True

    isBoundary (step '\u{0301}' (step 'e' start)) == False

It costs O(1).

```geng
isBoundary : State -> Bool
```

Is there a cluster boundary before the last character `step` was given?

    isBoundary (step 'b' (step 'a' start)) == True

It costs O(1).
