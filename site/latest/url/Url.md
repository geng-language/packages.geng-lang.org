## Url  (url 0.1.0)

Builds for every target.

A URL taken apart into its protocol, host, port, path, query and
fragment, and put back together; and percent-encoding.

# URLs

```geng
type alias Url =
    { protocol : Protocol, host : String, port : Maybe Int, path : String, query : Maybe String, fragment : Maybe String }
```

In [the URI spec](https://tools.ietf.org/html/rfc3986), Tim Berners-Lee
says a URL looks like this:

```
  https://example.com:8042/over/there?name=ferret#nose
  \___/   \______________/\_________/ \_________/ \__/
    |            |            |            |        |
  scheme     authority       path        query   fragment
```

When a server receives a request, its address is a `Url` (the `url` of a
[`HttpServer.Request`](HttpServer#Request)), and so is a page's in the browser
([`Browser.Navigation.address`](Browser.Navigation#address), and each
[`Change`](Browser.Navigation#Change) of it). The
[`Url.Parser`](Url-Parser) module turns it into even nicer data.

If you want to create your own URLs, check out the [`Url.Builder`](Url-Builder)
module as well!

**Note:** This is a subset of all the full possibilities listed in the URI
spec. Specifically, it does not accept the `userinfo` segment you see in email
addresses like `tom@example.com`.

```geng
type Protocol
    = Http
    | Https
    | Other String
```

The URL's scheme. `Http` and `Https` are the web's, and `Other` is any
other, in lower case and without its `://`: `Other "ftp"`, `Other "ws"`,
`Other "file"` (url#1, Dnene133).

A scheme is read without regard to case, as the URI spec asks, and written in
lower case, so `HTTP://example.com` reads as `Http`.

- implicit instances: Eq Protocol, Ord Protocol, Inspect Protocol

```geng
toString : Url -> String
```

Turn a [`Url`](#Url) into a `String`.

```geng
fromString : String -> Maybe Url
```

Attempt to break a URL up into [`Url`](#Url). This is useful in
single-page apps when you want to parse certain chunks of a URL to figure out
what to show on screen.

    fromString "https://example.com:443"
    -- Just
    --   { protocol = Https
    --   , host = "example.com"
    --   , port = Just 443
    --   , path = "/"
    --   , query = Nothing
    --   , fragment = Nothing
    --   }

    fromString "https://example.com/hats?q=top%20hat"
    -- Just
    --   { protocol = Https
    --   , host = "example.com"
    --   , port = Nothing
    --   , path = "/hats"
    --   , query = Just "q=top%20hat"
    --   , fragment = Nothing
    --   }

    fromString "http://example.com/core/List/#map"
    -- Just
    --   { protocol = Http
    --   , host = "example.com"
    --   , port = Nothing
    --   , path = "/core/List/"
    --   , query = Nothing
    --   , fragment = Just "map"
    --   }

Any scheme reads, and only one that is not `http` or `https` may have an
empty host, as `file:` URLs do:

    fromString "ftp://example.com/pub"
    -- Just { protocol = Other "ftp", host = "example.com", path = "/pub", ... }

    fromString "file:///etc/hosts"
    -- Just { protocol = Other "file", host = "", path = "/etc/hosts", ... }

The conversion to segments can fail in some cases as well:

    fromString "example.com:443"        == Nothing  -- no protocol
    fromString "http://tom@example.com" == Nothing  -- userinfo disallowed
    fromString "http://#cats"           == Nothing  -- no host
    fromString "1http://example.com"    == Nothing  -- not a scheme

**Note:** This function does not use [`percentDecode`](#percentDecode) anything.
It just splits things up. [`Url.Parser`](Url-Parser) actually _needs_ the raw
`query` string to parse it properly. Otherwise it could get confused about `=`
and `&` characters!

# Percent-Encoding

```geng
percentEncode : String -> String
```

**Use [Url.Builder](Url-Builder) instead!** Functions like `absolute`,
`relative`, and `crossOrigin` already do this automatically! `percentEncode`
is only available so that extremely custom cases are possible, if needed.

Percent-encoding is how [the official URI spec][uri] “escapes” special
characters. You can still represent a `?` even though it is reserved for
queries.

This function exists in case you want to do something extra custom. Here are
some examples:

    -- standard ASCII encoding
    percentEncode "hat"   == "hat"
    percentEncode "to be" == "to%20be"
    percentEncode "99%"   == "99%25"

    -- non-standard, but widely accepted, UTF-8 encoding
    percentEncode "$" == "%24"
    percentEncode "¢" == "%C2%A2"
    percentEncode "€" == "%E2%82%AC"

This is the same behavior as JavaScript's [`encodeURIComponent`][js] function,
and the rules are described in more detail officially [here][s2] and with some
notes about Unicode [here][wiki].

[js]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent
[uri]: https://tools.ietf.org/html/rfc3986
[s2]: https://tools.ietf.org/html/rfc3986#section-2.1
[wiki]: https://en.wikipedia.org/wiki/Percent-encoding

```geng
percentDecode : String -> Maybe String
```

**Use [Url.Parser](Url-Parser) instead!** It will decode query
parameters appropriately already! `percentDecode` is only available so that
extremely custom cases are possible, if needed.

Check out the `percentEncode` function to learn about percent-encoding.
This function does the opposite! Here are the reverse examples:

    -- ASCII
    percentDecode "hat"       == Just "hat"
    percentDecode "to%20be"   == Just "to be"
    percentDecode "99%25"     == Just "99%"

    -- UTF-8
    percentDecode "%24"       == Just "$"
    percentDecode "%C2%A2"    == Just "¢"
    percentDecode "%E2%82%AC" == Just "€"

Why is it a `Maybe` though? Well, these strings come from strangers on the
internet as a bunch of bits and may have encoding problems. For example:

    percentDecode "%"   == Nothing  -- not followed by two hex digits
    percentDecode "%XY" == Nothing  -- not followed by two HEX digits
    percentDecode "%C2" == Nothing  -- half of the "¢" encoding "%C2%A2"

This is the same behavior as JavaScript's [`decodeURIComponent`][js] function.

[js]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/decodeURIComponent
