## String.Parser.Advanced  (core 0.1.0)

Builds for every target.

Functions for turning unstructured strings into structured data. This module
extends [String.Parser](String.Parser) with custom errors and payloads, so you
can better explain to end users what went wrong.

## Parsers
## Costs

A parser reads an `Array Char` that [`run`](#run) makes of the whole source
once, in O(n). Reading a character is then an `Array.get`, O(1) on every target
(on the BEAM the array is a tuple), and an offset is a code-point index. A
combinator costs O(1) beyond the parsers it runs, a chomper costs the
characters it reads, and a parser that answers a string copies the characters
it cut. The payload is carried in the parser's state and costs nothing until it
is read or changed. The sentences below give each function's cost per run of
the parser it builds, not counting the parsers and functions it is given.

```geng
type Parser payload problem value
```

An advanced `Parser` gives two ways to improve your error messages:

- `problem` &mdash; Instead of all errors being a `String`, you can create a
custom type like `type Problem = BadIndent | BadKeyword String` and track
problems much more precisely.
- `payload` &mdash; Sometimes you want to track information while you're parsing.
This could be things like comments for when you want to format code, indentation
levels, or what you're currently trying to parse. The payload gives you a place
to store arbitrary data, should you need it.

I recommend starting with the simpler [String.Parser][String.Parser] module though, and
when you feel comfortable and want better error messages, you can create a type
alias like this:

```gren
import Parser.Advanced

type alias MyParser a =
  Parser.Advanced.Parser Payload Problem a

type Payload = Definition String | List | Record

type Problem = BadIndent | BadKeyword String
```

All of the functions from `String.Parser` should exist in `String.Parser.Advanced` in some
form, allowing you to switch over pretty easily.

```geng
run : Parser p x a -> p -> String -> Result (Array (DeadEnd p x)) a
```

This works just like [String.Parser.run](String.Parser#run), except it requires
an intial payload value and will return more precise information for each dead
end.

It costs O(n) in the length of the source, which it turns into an `Array Char`
before parsing, plus what the parser costs, plus the dead ends it collects on a
failure.

- ownership: takes `initialPayload`

```geng
type alias DeadEnd payload problem =
    { row : Int, col : Int, problem : problem, payload : payload }
```

Say you are parsing a function named `viewHealthData` that contains a list.
You might get a `DeadEnd` like this:

```gren
{ row = 18
, col = 22
, problem = UnexpectedComma
, payload = List
}
```

We're using the `payload` to keep track of what we were parsing when the error
occurred. So in the error message, we can say that "I ran into an issue when
parsing a list. It looks like there is an extra comma." Or maybe something even
better!

By tracking the `row` and `col` where the problem occurred along with the payload,
we can provide helpful context about what the parser was doing. This is much
better than just marking where the problem manifested without any additional
information about the parsing state.

**Note:** Rows and columns are counted like a text editor. The beginning is `row=1`
and `col=1`. The `col` increments as characters are chomped. When a `\n` is chomped,
`row` is incremented and `col` starts over again at `1`.

## Payload

```geng
getPayload : Parser payload x payload
```

This allows you to extract the payload from the parser. You might use this
during parsing to consult the current, or previous, indentation level. Maybe you
want the payload at the end of parsing to report some interesting statistics, or
to include some optional constructs in certain cases (like comments while code formatting).

  intWithPayload : Parser Payload error { int : Int, payload : Payload }
  intWithPayload =
    succeed (\integer payload -> { int = integer, payload = payload })
      |> keep int
      |> keep getPayload

It costs O(1).

- ownership: may keep a value of type payload twice

```geng
setPayload : payload -> Parser payload x a -> Parser payload x a
```

This is how you set the payload. For example, here is a rough outline of some code
that uses `setPayload` to mark when you are parsing a specific definition:

    type Payload
      = Definition String
      | List

    definition : Parser Payload Problem Expr
    definition =
      functionName
        |> andThen definitionBody

    definitionBody : String -> Parser Payload Problem Expr
    definitionBody name =
      setPayload (Definition name) <|
        succeed (Function name)
          |> keep arguments
          |> skip (token "=" ExpectingEquals)
          |> keep expression

    functionName : Parser c Problem String
    functionName =
      variable
        { start = Char.isLower
        , inner = Char.isAlphaNum
        , expecting = ExpectingFunctionName
        }

First we parse the function name, and then we parse the rest of the definition.
Importantly, we call `setPayload` so that any dead end that occurs in
`definitionBody` will get this extra payload information. That way you can say
things like, "I was expecting an equals sign in the `view` definition".

Keep in mind that the `payload` will be changed for the entire duration of
parsing, and not just for this particular parser. Take a look at [scopedUpdatePayload](#scopedUpdatePayload)
for more info.

It costs O(1) beyond the parser.

- ownership: takes `payload`
- ownership: may keep a value of type payload twice

```geng
updatePayload : (payload -> payload) -> Parser payload x a -> Parser payload x a
```

Like `setPayload`, but with the option of modifying a subset of the payload
instead of replacing it entirely. This might be helpful when you're using the
payload to keep track of multiple things.

Like `setPayload`, the payload changes aren't automaticly reverted.

It costs O(1) beyond the parser and one call of the function.

- ownership: keeps `updater` after it returns
- ownership: may call `updater` more than once
- ownership: may keep a value of type payload twice

```geng
scopedUpdatePayload : (payload -> val) -> (payload -> val) -> (val -> payload -> payload) -> Parser payload x a -> Parser payload x a
```

This works like [updatePayload](String.Parser.Advanced#updatePayload), except it
allows you to revert the payload back to it's original state when a parser is done.
Effectively, it allows you to scope a payload value to a specific parser.

    definitionBody : String -> Parser Payload Problem Expr
    definitionBody name =
      setPayload (Definition name) <|
        succeed (Function name)
          |> keep arguments
          |> skip (token "=" ExpectingEquals)
          |> keep
            ( Parser.scopedUpdatePayload
              (\payload -> payload.indentLevel + 1)
              .indentLevel
              (\nextValue payload -> { payload | indentLevel = nextValue })
              expression
            )

In the above expression, the `indentLevel` is increased for parsing the `expression`, but
reverted to its original value after.

It costs O(1) beyond the parser and one call of each of its three functions,
plus one more call of `update` when the parser succeeds.

- ownership: keeps `beforeGet` after it returns
- ownership: may call `beforeGet` more than once
- ownership: keeps `afterGet` after it returns
- ownership: may call `afterGet` more than once
- ownership: keeps `update` after it returns
- ownership: may call `update` more than once
- ownership: may keep a value of type payload twice
- ownership: lends `beforeGet` its 1st argument to look at
- ownership: lends `afterGet` its 1st argument to look at
- ownership: lends `update` its 2nd argument to look at

## Error formatting

```geng
renderDeadEnds : Output out -> Extract payload problem -> String -> Array (DeadEnd payload problem) -> Array out
```

Render an array of `DeadEnd`s.

The [String](String#String) should be the same that was passed to the failing parser.

This returns a list of renderable "pieces", explaining what went wrong and where.

It costs O(n + d²) in the length n of the source and the number d of dead ends:
it splits the source into lines and groups the dead ends by position, scanning
the rest of them for each group.

- ownership: takes `output`
- ownership: takes `deadEnds`
- ownership: may keep a value of type out twice
- ownership: may keep a value of type payload twice
- ownership: may keep a value of type problem twice

```geng
type alias Output out =
    { text : String -> out, formatCaret : out -> out, newline : out, formatContext : out -> out, linesOfExtraContext : Int }
```

Describes how to output the various parts of the error message.

```geng
type alias Extract payload problem =
    { deadEndToString : DeadEnd payload problem -> { row : Int, col : Int, context : String }, problemToString : problem -> Expected }
```

Describes how to get the context stack from a `DeadEnd` and how to extract expectations
information from a problem.

```geng
type Expected
    = Expected String
    | Other String
```

A problem is often of the form "expected `something`". This type is used to group those
together.

- implicit instances: Eq Expected, Ord Expected, Inspect Expected

* * *
**Everything past here works just like in the
[String.Parser](String.Parser) module, except that
you need to provide a `Problem` for certain scenarios.**
* * *

## Building Blocks

```geng
int : x -> Parser c x Int
```

Just like [String.Parser.int](String.Parser#int) where you have to handle negation
yourself. The only difference is that you provide a problem in case
the parser fails.

It costs O(k) in the k digits it reads, which it chomps, copies into a string
and converts.

- ownership: takes `invalid`
- ownership: may keep a value of type x twice
- ownership: may keep a value of type c twice

```geng
token : String -> x -> Parser c x {}
```

Just like [String.Parser.token](String.Parser#token) except you provide a
problem in case the parser fails.

It costs O(m) in the length m of the token, which it compares character by
character with the source.

- ownership: takes `expecting`
- ownership: may keep a value of type x twice

```geng
keyword : String -> x -> Parser c x {}
```

Just like [String.Parser.keyword](String.Parser#keyword) except you provide a
problem in case the parser fails:

    let_ : Parser Payload Problem {}
    let_ =
      keyword "let" ExpectingLet

**Note:** this would fail to chomp `letter` because of the subsequent
characters. Use [token](String.Parser.Advanced#token) if you do not want that last letter check.

It costs O(m) in the length m of the keyword, which it compares character by
character with the source, plus one Unicode table lookup for the character
after it.

- ownership: takes `expecting`
- ownership: may keep a value of type x twice

```geng
variable : { start : Char -> Bool, inner : Char -> Bool, expecting : x } -> Parser c x String
```

Just like [String.Parser.variable](String.Parser#variable) except you specify the
problem yourself.

It costs O(k) in the k characters of the name, one call of `start` or `inner`
each, and copies the name into a new string.

- ownership: takes `i`
- ownership: may keep a value of type x twice

```geng
end : x -> Parser c x {}
```

Just like [String.Parser.end](String.Parser#end) except you provide the problem that
arises when the parser is not at the end of the input.

It costs O(1).

- ownership: takes `x`
- ownership: may keep a value of type x twice

## Pipelines

```geng
succeed : a -> Parser c x a
```

Just like [String.Parser.succeed](String.Parser#succeed)

It costs O(1).

- ownership: takes `a`
- ownership: may keep a value of type a twice

```geng
keep : Parser c x a -> Parser c x (a -> b) -> Parser c x b
```

Just like [keep](String.Parser#keep) from the `String.Parser` module.

It costs O(1) beyond the two parsers it runs.

```geng
skip : Parser c x ignore -> Parser c x keep -> Parser c x keep
```

Just like [skip](String.Parser#skip) from the `String.Parser` module.

It costs O(1) beyond the two parsers it runs.

```geng
lazy : ({} -> Parser c x a) -> Parser c x a
```

Just like [String.Parser.lazy](String.Parser#lazy)

It costs O(1) beyond the parser, and calls the function to build that parser
each time it runs.

- ownership: keeps `thunk` after it returns
- ownership: may call `thunk` more than once

```geng
andThen : (a -> Parser c x b) -> Parser c x a -> Parser c x b
```

Just like [String.Parser.andThen](String.Parser#andThen)

It costs O(1) beyond the parser and the function, which builds the next parser
each time it runs.

- ownership: keeps `callback` after it returns
- ownership: may call `callback` more than once

```geng
problem : x -> Parser c x a
```

Just like [String.Parser.problem](String.Parser#problem) except you provide a custom
type for your problem.

It costs O(1).

- ownership: takes `x`
- ownership: may keep a value of type x twice

## Branches

```geng
oneOf : Array (Parser c x a) -> Parser c x a
```

Just like [String.Parser.oneOf](String.Parser#oneOf)

It costs the alternatives it tries, in order, until one succeeds or one fails
after chomping; on the BEAM each step to the next alternative copies the rest
of an array shorter than 64.

- ownership: may keep a value of type c twice
- ownership: may keep a value of type x twice
- ownership: may keep a value of type a twice

```geng
map : (a -> b) -> Parser c x a -> Parser c x b
```

Just like [String.Parser.map](String.Parser#map)

It costs O(1) beyond the parser and one call of the function.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

```geng
mapError : (errA -> errB) -> Parser c errA x -> Parser c errB x
```

Transform the `Error` of a parser.

It costs O(1) beyond the parser when that parser succeeds, and when it fails,
one call of the function for each dead end it collected.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

```geng
backtrackable : Parser c x a -> Parser c x a
```

Just like [String.Parser.backtrackable](String.Parser#backtrackable)

It costs O(1) beyond the parser.

```geng
commit : a -> Parser c x a
```

Just like [String.Parser.commit](String.Parser#commit)

It costs O(1).

- ownership: takes `a`
- ownership: may keep a value of type a twice

## Loops

```geng
sequence : { start : Token x, separator : Token x, end : Token x, spaces : Parser c x {}, item : Parser c x a, trailing : Trailing } -> Parser c x (Array a)
```

Just like [String.Parser.sequence](String.Parser#sequence) except with `Token` records for
the start, separator, and end. That way you can specify your custom type of
problem for when something is not found.

It costs O(1) per item and separator beyond the parsers it runs, pushing each
item onto the newest array, which writes in place, so a sequence of k items is
linear in k (on the BEAM a push is O(log₃₂ k)).

- ownership: takes `i`
- ownership: may keep a value of type x twice
- ownership: may keep a value of type c twice
- ownership: may keep a value of type a twice

```geng
type alias Token x =
    { string : String, expecting : x }
```

Contains a string that we expect to chomp and the problem we'll return in case
the parser fails.

```geng
type Trailing
    = Forbidden
    | Optional
    | Mandatory
```

What’s the deal with trailing commas? Are they `Forbidden`?
Are they `Optional`? Are they `Mandatory`? Welcome to [shapes
club](https://poorlydrawnlines.com/comic/shapes-club/)!

- implicit instances: Eq Trailing, Ord Trailing, Inspect Trailing

```geng
loop : state -> (state -> Parser c x (Step state a)) -> Parser c x a
```

Just like [String.Parser.loop](String.Parser#loop)

It costs O(1) a step beyond the parser the function builds for that step, so a
loop costs the sum of its steps.

- ownership: takes `state`
- ownership: keeps `callback` after it returns
- ownership: may call `callback` more than once
- ownership: may keep a value of type state twice

```geng
type Step state a
    = Loop state
    | Done a
```

Just like [String.Parser.Step](String.Parser#Step)

- implicit instances: (Eq a, Eq state) => Eq (Step state a), (Ord a, Ord state) => Ord (Step state a), (Inspect a, Inspect state) => Inspect (Step state a)

```geng
many : Parser c x a -> Parser c x (Array a)
```

Just like [String.Parser.many](String.Parser#many)

It costs O(1) per item beyond the item parser, and collects the items in an
`Array.Builder`, so n items take time linear in n.

## Whitespace

```geng
spaces : Parser c x {}
```

Just like [String.Parser.spaces](String.Parser#spaces)

It costs O(k) in the k characters it chomps.

```geng
lineComment : String -> x -> Parser c x {}
```

Just like [String.Parser.lineComment](String.Parser#lineComment) except you provide a
problem in case the parser fails.

It costs O(k) in the k characters of the comment, the token and then the rest
of the line.

- ownership: takes `expecting`
- ownership: may keep a value of type x twice

```geng
multiComment : Token x -> Token x -> Nestable -> Parser c x {}
```

Just like [String.Parser.multiComment](String.Parser#multiComment) except with a
`Token` for the open and close symbols.

It costs O(k·m) at worst, k being the comment's length and m the closing
token's, because it tries the closing token at each character and stops at the
first difference; a `Nestable` comment also goes one call deeper for each
character it meets that starts the opening or the closing token.

- ownership: takes `open`
- ownership: takes `close`
- ownership: may keep a value of type x twice
- ownership: may keep a value of type c twice

```geng
type Nestable
    = NotNestable
    | Nestable
```

Works just like [String.Parser.Nestable](String.Parser#Nestable) to help distinguish
between unnestable and nestable comments.

- implicit instances: Eq Nestable, Ord Nestable, Inspect Nestable

## Chompers

```geng
getChompedString : Parser c x a -> Parser c x String
```

Just like [String.Parser.getChompedString](String.Parser#getChompedString)

It costs O(k) beyond its parser, k being the number of characters that parser
chomped, which it copies into a new string.

```geng
chompIf : (Char -> Bool) -> x -> Parser c x {}
```

Just like [String.Parser.chompIf](String.Parser#chompIf) except you provide a problem
in case a character cannot be chomped.

It costs O(1) and one call of the test.

- ownership: keeps `isGood` after it returns
- ownership: may call `isGood` more than once
- ownership: takes `expecting`
- ownership: may keep a value of type x twice

```geng
chompChar : Char -> x -> Parser c x {}
```

Just like [String.Parser.chompChar](String.Parser#chompChar) except you provide a problem
in case a character cannot be chomped.

It costs O(1).

- ownership: takes `expecting`
- ownership: may keep a value of type x twice

```geng
chompWhile : (Char -> Bool) -> Parser c x {}
```

Just like [String.Parser.chompWhile](String.Parser#chompWhile)

It costs O(k) in the k characters it chomps, one call of the test each and one
more for the character that stops it.

- ownership: keeps `isGood` after it returns
- ownership: may call `isGood` more than once

```geng
chompUntil : String -> x -> Parser c x {}
```

Just like [String.Parser.chompUntil](String.Parser#chompUntil) except you provide the
problem in case you chomp all the way to the end of the input without finding
what you need.

It costs O(k·m) at worst, k being the number of characters it passes and m the
length of the string it looks for, because it tries that string at each
character and stops at the first difference.

- ownership: takes `expecting`
- ownership: may keep a value of type x twice

```geng
chompUntilEndOr : String -> Parser c x {}
```

Just like [String.Parser.chompUntilEndOr](String.Parser#chompUntilEndOr)

It costs O(k·m) at worst, k being the number of characters it passes and m the
length of the string it looks for, because it tries that string at each
character and stops at the first difference.

```geng
mapChompedString : (String -> a -> b) -> Parser c x a -> Parser c x b
```

Just like [String.Parser.mapChompedString](String.Parser#mapChompedString)

It costs O(k) beyond its parser and one call of the function, k being the
number of characters that parser chomped, which it copies into a new string.

- ownership: keeps `func` after it returns
- ownership: may call `func` more than once

## Positions

```geng
getPosition : Parser c x { row : Int, col : Int }
```

Just like [String.Parser.getPosition](String.Parser#getPosition)

It costs O(1).

```geng
getRow : Parser c x Int
```

Just like [String.Parser.getRow](String.Parser#getRow)

It costs O(1).

```geng
getCol : Parser c x Int
```

Just like [String.Parser.getCol](String.Parser#getCol)

It costs O(1).

```geng
getOffset : Parser c x Int
```

Just like [String.Parser.getOffset](String.Parser#getOffset)

It costs O(1).

```geng
getSource : Parser c x String
```

Just like [String.Parser.getSource](String.Parser#getSource)

It costs O(1); passing what it answers to `String.slice` costs the length of
the whole source at every call, where [`getChompedString`](#getChompedString)
costs only what it cuts.
