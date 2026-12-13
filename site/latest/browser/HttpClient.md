## HttpClient  (browser 0.1.0)

Builds for js, wasm only.

A module for communicating over HTTP.

You start by building a [RequestConfiguration](#RequestConfiguration) type, which represents the request you'll make to a server. Once done,
you do a `send`, which represents the response as a `Task`. To receive a body a piece at a time, for instance
to show a progress bar or to decode a response incrementally, use [expectStream](#expectStream).

This is `node`'s `HttpClient`, over the browser's `fetch`, so a program reads
the same on either side. What the browser changes:

  - A request's body cannot be a stream: no browser sends one over HTTP/1.1.
  - A URL is resolved against the page's address, so `"books/zh.json"` asks
    for the file beside the page.
  - A header the browser would drop or change is refused with `BadHeaders`
    before anything is sent: a name that is not a token, a value that is not
    printable ASCII, and a name the browser keeps for itself, such as `Host`,
    `Cookie`, `Origin` or one starting `Sec-` or `Proxy-`.
  - A server on another origin must allow the page to read its answer (CORS).
    When it does not, the request fails with `NetworkError`, as an unreachable
    server does: the browser does not say which. The request may have been
    sent even so, with only its answer refused, which is one reason the
    permission is needed here too.
  - A response's text is decoded as UTF-8, whatever its charset. Use
    [expectBytes](#expectBytes) for another encoding.

## Initialization

Code that wishes to perform HTTP requests require a permission to do so.

```geng
type Permission
```

A value that represents the permission to perform HTTP requests.

Only code you trust should be granted permission.

```geng
initialize : Task x Permission
```

Call this during application initialization to get the permission to perform any kind of HTTP request.

```geng
initializeForHost : String -> Task x Permission
```

Call during application initialization to get a permission for one host,
given as a base URL: a scheme, a host, a port if it is not the scheme's, and a
path if requests are to stay under one.

    initializeForHost "https://api.example.com/v1"

A request's URL is appended to the base (`"/users"` asks for
`https://api.example.com/v1/users`), or may be a full URL. Either way it must
have the base's scheme, host and port, and a path at or under the base's; one
that does not fails with [`BadUrl`](#Error) saying why, and no request is made.
So `":8080/"`, `".example.net/"` and `"/../admin"` are refused, as is any full
URL to another host.

## Request configuration

In order to send something over HTTP, you first need a description of how that request will look like.

```geng
type alias RequestConfiguration responseType =
    { method : Method, url : String, headers : Dict String (Array String), body : Body, expect : Expect responseType, timeout : Int }
```

Describes the request to be made. Use [get](#get), [post](#post) or [request](#request) to initialize
this value, then customize it using the following `with` functions.

```geng
get : String -> RequestConfiguration {}
```

Initializes the configuration for a simple GET request to the given url.

```geng
post : String -> RequestConfiguration {}
```

Initializes the configuration for a simple POST request to the given url.

```geng
request : Method -> String -> RequestConfiguration {}
```

Initializes a request configuration with the given method and url.

## Methods

```geng
type Method
    = GET
    | HEAD
    | POST
    | PUT
    | DELETE
    | CONNECT
    | TRACE
    | PATCH
    | UNKNOWN String
```

The HTTP method of a request. `node`'s is `HttpServer`'s; the browser has
no server, so this one is `HttpClient`'s own, with the same constructors.
A method `fetch` refuses, such as `TRACE` and `CONNECT`, fails with
`UnknownError` saying so, and nothing is sent.

- implicit instances: Eq Method, Ord Method, Inspect Method

```geng
methodToString : Method -> String
```

String representation of method

## Timeouts

A timeout represents how long you're willing to wait before giving up on receiving
a response from the server. Servers might not respond for any number of reasons, like bugs or huge amounts of traffic,
so it is a good idea to return an error to the user instead of waiting "forever" for a response.

```geng
defaultTimeout : Int
```

This is the default timeout value. It is set to 10 seconds.
If you don't use [withTimeout](#withTimeout) to set a timeout specifically, 
this value will be used.

```geng
withTimeout : Int -> RequestConfiguration a -> RequestConfiguration a
```

Lets you specify a timeout, in milliseconds, for a request.
If the server doesn't respond to your request within the given timeout, the request
will fail with a Timeout [Error](#Error).

## Headers

Every HTTP request can have arbitrary metadata attached, called headers. Headers allow you to attach things like
authorization information, how the body is encoded or the name of the client making the request.

It might be interesting to read this [list of HTTP header fields](https://en.wikipedia.org/wiki/List_of_HTTP_header_fields).

```geng
withHeader : String -> String -> RequestConfiguration a -> RequestConfiguration a
```

A header is a key-value pair of strings that says something about the request.
Examples include the length of the body, authentication information, name of the client making the request, etc.

- ownership: may keep a value of type a twice

```geng
withDuplicatedHeader : String -> String -> RequestConfiguration a -> RequestConfiguration a
```

Header keys doesn't have to be unique. You're allowed to send the same kind of header
multiple times, like sending multiple cookies. The behaviour of [withHeader](#withHeader) will
replace the value of an already set header. This function will not.

- ownership: may keep a value of type a twice

## Request body

The request body is the actual data that you wish to send to a server.

```geng
type Body
```

The body represents the main data that you will send in the HTTP request.

```geng
withEmptyBody : RequestConfiguration a -> RequestConfiguration a
```

Removes the body from the [RequestConfiguration](#RequestConfiguration).
You normally don't have to use this function, as an empty body is the default.

If the "Content-Type" header is set, this function will remove it.

- ownership: may keep a value of type a twice

```geng
withStringBody : String -> String -> RequestConfiguration a -> RequestConfiguration a
```

Sets the given string as the request body. You need to provide a mime type to
describe what the string contains. This mime type will be set as the "Content-Type"
header, potentially overwriting the header if it has already been set.

- ownership: may keep a value of type a twice

```geng
withJsonBody : Value -> RequestConfiguration a -> RequestConfiguration a
```

Sets the provided Json value the request body. A "Content-Type" header will be
attached to the request with a value of "application/json", potentially overwriting
the header if it has already been set.

- ownership: may keep a value of type a twice

```geng
withBytesBody : String -> Bytes -> RequestConfiguration a -> RequestConfiguration a
```

Sets the provided Bytes value as the request body. You need to provide a mime type to
desribe what the bytes represent. This mime type will be set as the "Content-Type" header,
potentially overwriting the header if it has already been set.

- ownership: may keep a value of type a twice

## Expected response body

Once a request has been sent, you usually get a response. The `Expect` type represents
what we expect the response body to be.

```geng
type Expect a
```

This describes what you expect the server will respond with when it receives your request.

```geng
expectAnything : RequestConfiguration a -> RequestConfiguration {}
```

Use this when you you don't really care what the server responds with. Anything is fine.
Actually, this is the default value so you probably don't need to use this at all.

- ownership: may keep a value of type a twice

```geng
expectNothing : RequestConfiguration a -> RequestConfiguration {}
```

Expect _exactly_ nothing. Use this when you want a request to fail if the server responds with
anything at all.

- ownership: may keep a value of type a twice

```geng
expectString : RequestConfiguration a -> RequestConfiguration String
```

Use this when you expect the server to respond with a string.

- ownership: may keep a value of type a twice

```geng
expectJson : Decoder a -> RequestConfiguration x -> RequestConfiguration a
```

Use this when you expect a Json response. The request will fail if the provided decoder fails.

- ownership: may keep a value of type x twice

```geng
expectBytes : RequestConfiguration a -> RequestConfiguration Bytes
```

Use this when you want to treat the response as bytes. This will likely never fail, as anything
can be interpreted as bytes.

- ownership: may keep a value of type a twice

```geng
expectStream : RequestConfiguration a -> RequestConfiguration (Readable Bytes)
```

Use this when you want to treat the response as a readable Stream of bytes.

- ownership: may keep a value of type a twice

## Send

Once your `Response` is configured, you'll want to actually send the request.

```geng
send : Permission -> RequestConfiguration expectedBody -> Task Error (Response expectedBody)
```

Send a request. The task will either complete with a successful [Response](#Response), or an [Error](#Error).

Under a permission from [`initializeForHost`](#initializeForHost), a URL that
leaves its host or its path fails with `BadUrl`, and nothing is sent.

- ownership: may keep a value of type expectedBody twice

```geng
type alias Response data =
    { statusCode : Int, statusText : String, headers : Dict String (Array String), data : data }
```

The response from the server.

* statusCode: A numerical value that gives an indication of how the request went.
It might be a good idea to read this [list of HTTP status codes](https://en.wikipedia.org/wiki/List_of_HTTP_status_codes).
* statusText: A human readable interpretation of the status code.
* headers: The headers returned by the server.
* data: The data returned by the server. The type depends on the [Expect](#Expect) value you set on the request.

## Errors

```geng
type Error
    = BadUrl String
    | BadHeaders
    | BadStatus (Response Bytes)
    | UnexpectedResponseBody String
    | Timeout
    | NetworkError String
    | UnknownError String
```

A HTTP request can fail in a number of ways.

* BadUrl: Something is wrong with the URL you provided.
* BadHeaders: A header is one the browser would drop or change: a name that is not a token, a value that is not
printable ASCII, or a name the browser keeps for itself (`Host`, `Cookie`, `Origin`, `Sec-…`, `Proxy-…` and the rest of
the Fetch standard's list). Nothing is sent.
* BadStatus: The status code indicates that the response didn't go well. The [Response](#Response) is attached.
* Timeout: The request timed out. The server didn't respond as quickly as you expected it would.
* NetworkError: No answer could be read: the server could not be reached, the page is offline, or a server on
another origin did not allow the page to read its answer (CORS). The browser does not say which, so this holds its
own message, with the method and the URL.
* UnknownError: `fetch` refused the request for another reason, which this holds, such as a `GET` with a body or a
method the browser does not send.

- implicit instances: Eq Error, Inspect Error

```geng
errorToString : Error -> String
```

Gives a brief description of an error.
