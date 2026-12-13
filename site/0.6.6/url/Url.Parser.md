## Url.Parser  (url 6.0.0)

Builds for every target.

Parsing a URL's path, and its query and fragment, into your own types.

In [the URI spec](https://tools.ietf.org/html/rfc3986), Tim Berners-Lee
says a URL looks like this:

```
  https://example.com:8042/over/there?name=ferret#nose
  \___/   \______________/\_________/ \_________/ \__/
    |            |            |            |        |
  scheme     authority       path        query   fragment
```

This module is primarily for parsing the `path` part. Each path segment is
percent-decoded before a parser sees it, after the path is split at its
slashes, so `%2F` is a `/` inside one segment, and a path with an escape that
does not decode parses to nothing (url#4, Dnene134). That is what
[`Url.Builder`](Url-Builder) encodes.


# Primitives

```geng
type Parser a b
```

Turn URLs like `/blog/42/cat-herding-techniques` into nice Geng data.

```geng
string : Parser (String -> a) a
```

Parse a segment of the path as a `String`.

    -- /alice/      ==>  Just "alice"
    -- /bob         ==>  Just "bob"
    -- /42/         ==>  Just "42"
    -- /a%2Fb%20c   ==>  Just "a/b c"
    -- /            ==>  Nothing

```geng
int : Parser (Int -> a) a
```

Parse a segment of the path as an `Int`.

    -- /alice/  ==>  Nothing
    -- /bob     ==>  Nothing
    -- /42/     ==>  Just 42
    -- /        ==>  Nothing

```geng
s : String -> Parser a a
```

Parse a segment of the path if it matches a given string. It is almost
always used with [`slash`](#slash) or [`oneOf`](#oneOf). For example:

    blog : Parser (Int -> a) a
    blog =
      slash (s "blog") int

    -- /blog/42  ==>  Just 42
    -- /tree/42  ==>  Nothing

The path segment must be an exact match!

# Path

```geng
slash : Parser a b -> Parser b c -> Parser a c
```

Parse a path with multiple segments.

Geng has no user-defined operators, so what Gren's `url` wrote as
`s "blog" </> int` is `slash (s "blog") int` here.

    blog : Parser (Int -> a) a
    blog =
      slash (s "blog") int

    -- /blog/35/  ==>  Just 35
    -- /blog/42   ==>  Just 42
    -- /blog/     ==>  Nothing
    -- /42/       ==>  Nothing

    search : Parser (String -> a) a
    search =
      slash (s "search") string

    -- /search/wolf/  ==>  Just "wolf"
    -- /search/frog   ==>  Just "frog"
    -- /search/       ==>  Nothing
    -- /wolf/         ==>  Nothing

```geng
map : a -> Parser a b -> Parser (b -> c) c
```

Transform a path parser.

    type alias Comment = { user : String, id : Int }

    userAndId : Parser (String -> Int -> a) a
    userAndId =
      slash (s "user") (slash string (slash (s "comment") int))

    comment : Parser (Comment -> a) a
    comment =
      map Comment userAndId

    -- /user/bob/comment/42  ==>  Just { user = "bob", id = 42 }
    -- /user/tom/comment/35  ==>  Just { user = "tom", id = 35 }
    -- /user/sam/             ==>  Nothing

- ownership: takes `subValue`
- ownership: may keep a value of type a twice

```geng
oneOf : Array (Parser a b) -> Parser a b
```

Try a bunch of different path parsers.

    type Route
      = Topic String
      | Blog Int
      | User String
      | Comment String Int

    route : Parser (Route -> a) a
    route =
      oneOf
        [ map Topic   (slash (s "topic") string)
        , map Blog    (slash (s "blog") int)
        , map User    (slash (s "user") string)
        , map Comment (slash (s "user") (slash string (slash (s "comment") int)))
        ]

    -- /topic/wolf           ==>  Just (Topic "wolf")
    -- /topic/               ==>  Nothing

    -- /blog/42               ==>  Just (Blog 42)
    -- /blog/wolf             ==>  Nothing

    -- /user/sam/             ==>  Just (User "sam")
    -- /user/bob/comment/42  ==>  Just (Comment "bob" 42)
    -- /user/tom/comment/35  ==>  Just (Comment "tom" 35)
    -- /user/                 ==>  Nothing

If there are multiple parsers that could succeed, the first one wins.

- ownership: may keep a value of type a twice
- ownership: may keep a value of type b twice

```geng
top : Parser a a
```

A parser that does not consume any path segments.

    type Route = Overview | Post Int

    blog : Parser (BlogRoute -> a) a
    blog =
      slash (s "blog")
        (oneOf
          [ map Overview top
          , map Post (slash (s "post") int)
          ])

    -- /blog/         ==>  Just Overview
    -- /blog/post/42  ==>  Just (Post 42)

```geng
custom : String -> (String -> Maybe a) -> Parser (a -> b) b
```

Create a custom path segment parser. Here is how it is used to define the
`int` parser:

    int : Parser (Int -> a) a
    int =
      custom "NUMBER" String.toInt

You can use it to define something like “only CSS files” like this:

    css : Parser (String -> a) a
    css =
      custom "CSS_FILE" <| \segment ->
        if String.endsWith ".css" segment then
          Just segment
        else
          Nothing

- ownership: keeps `stringToSomething` after it returns
- ownership: may call `stringToSomething` more than once

# Query

```geng
questionMark : Parser a (query -> b) -> Parser query -> Parser a b
```

The [`Url.Parser.Query`](Url-Parser-Query) module defines its own
[`Parser`](Url-Parser-Query#Parser) type. This function helps you use those
with normal parsers. For example, maybe you want to add a search feature to
your blog website:

    import Url.Parser.Query as Query

    type Route
      = Overview (Maybe String)
      | Post Int

    blog : Parser (Route -> a) a
    blog =
      oneOf
        [ map Overview (questionMark (s "blog") (Query.string "q"))
        , map Post (slash (s "blog") int)
        ]

    -- /blog/           ==>  Just (Overview Nothing)
    -- /blog/?q=wolf    ==>  Just (Overview (Just "wolf"))
    -- /blog/wolf       ==>  Nothing
    -- /blog/42         ==>  Just (Post 42)
    -- /blog/42?q=wolf  ==>  Just (Post 42)
    -- /blog/42/wolf    ==>  Nothing

```geng
query : Parser query -> Parser (query -> a) a
```

The [`Url.Parser.Query`](Url-Parser-Query) module defines its own
[`Parser`](Url-Parser-Query#Parser) type. This function is a helper to convert
those into normal parsers.

    import Url.Parser.Query as Query

    -- the following expressions are both the same!
    --
    -- questionMark (s "blog") (Query.string "search")
    -- slash (s "blog") (query (Query.string "search"))

This may be handy if you need query parameters but are not parsing any path
segments.

# Fragment

```geng
fragment : (Maybe String -> fragment) -> Parser (fragment -> a) a
```

Create a parser for the URL fragment, the stuff after the `#`. This can
be handy for handling links to DOM elements within a page. Pages like this one!

    type alias Docs =
      (String, Maybe String)

    docs : Parser (Docs -> a) a
    docs =
      map Tuple.pair (slash string (fragment identity))

    -- /List/map   ==>  Nothing
    -- /List/#map  ==>  Just ("List", Just "map")
    -- /List#map   ==>  Just ("List", Just "map")
    -- /List#      ==>  Just ("List", Just "")
    -- /List       ==>  Just ("List", Nothing)
    -- /           ==>  Nothing

- ownership: keeps `toFrag` after it returns
- ownership: may call `toFrag` more than once

# Run Parsers

```geng
parse : Parser (a -> a) a -> Url -> Maybe a
```

Actually run a parser! You provide some [`Url`](Url#Url) that
represent a valid URL. From there `parse` runs your parser on the path, query
parameters, and fragment.

    import Url
    import Url.Parser exposing (Parser, parse, int, map, oneOf, s, slash, top)

    type Route = Home | Blog Int | NotFound

    route : Parser (Route -> a) a
    route =
      oneOf
        [ map Home top
        , map Blog (slash (s "blog") int)
        ]

    toRoute : String -> Route
    toRoute string =
      when Url.fromString string is
        Nothing ->
          NotFound

        Just url ->
          Maybe.withDefault NotFound (parse route url)

    -- toRoute "/blog/42"                            ==  NotFound
    -- toRoute "https://example.com/"                ==  Home
    -- toRoute "https://example.com/blog"            ==  NotFound
    -- toRoute "https://example.com/blog/42"         ==  Blog 42
    -- toRoute "https://example.com/blog/42/"        ==  Blog 42
    -- toRoute "https://example.com/blog/42#wolf"    ==  Blog 42
    -- toRoute "https://example.com/blog/42?q=wolf"  ==  Blog 42
    -- toRoute "https://example.com/settings"        ==  NotFound

Functions like `toRoute` are useful in a server, to turn each request's
address (the `url` of a [`HttpServer.Request`](HttpServer#Request)) into the
route it asks for, and in the browser, to turn the page's address and each
[`Browser.Navigation.Change`](Browser.Navigation#Change) into the page to
show.
