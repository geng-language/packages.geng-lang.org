## Compiler.Parse.Context  (compiler-common 0.1.0)

Builds for every target.

This module defines the data which can be inferred
from a Geng source file during parsing, but which won't end up
in the resulting AST. This includes the current indentation
level while parsing, and the comments picked up along the way.

The reason we store comments is that they're useful when formatting
or generating code.

```geng
type alias Context =
    { indent : Int, lineStart : Int, comments : Array (Located Comment) }
```

The "hidden" state of a parser when parsing Geng code.

* `indent` - the current indentation level
* `lineStart` - the first non-whitespace character on the current line
* `comments` - comments we've parsed from the source code

The comments are an `Array`, not an `Array.Builder`: a backtracking parser
keeps the state it may go back to, so whatever the payload holds is shared,
and a value written in place may not be. A push onto the
newest array writes in place; one onto an older version, after an
alternative that read a comment fails, copies.

```geng
empty : Context
```

The initial `Context`. Use this to start parsing.

```geng
type Comment
    = Line String
    | Block String
```

There are two types of comments. Line- and block-comments.

- implicit instances: Eq Comment, Ord Comment, Inspect Comment
