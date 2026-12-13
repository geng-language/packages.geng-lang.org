## HttpServer  (node 6.1.3)

Builds for js, wasm only.

Create a server that can respond to HTTP requests.

Requests arrive in a [`Source`](Source#Source) you read in a loop, and each
one is answered with [`HttpServer.Response.send`](HttpServer.Response#send).

See the [example project](https://github.com/gren-lang/example-projects/blob/main/http-server/src/Main.gren) for what this looks like.
Or the [integration tests](https://github.com/gren-lang/integration-tests/blob/main/http-server/src/Main.gren) for a more robust example with routing and multiple response types.

## Initialization

```geng
type Permission
```

The permission to start a [`Server`](HttpServer.Server).

You get this from [`initialize`](HttpServer.initialize).

```geng
type Server
```

The HTTP server.

```geng
type ServerError
    = ServerError { code : String, message : String }
```

Error code and message from node.
Most likely from a failed attempt to start the server (e.g. `EADDRINUSE`).
Refer to the [node docs](https://nodejs.org/docs/latest-v18.x/api/errors.html) for details.

- implicit instances: Eq ServerError, Ord ServerError, Inspect ServerError

```geng
initialize : Task x Permission
```

Initialize the [`HttpServer`](HttpServer) module and get permission to create a server.

Only the application may call this, not a package it depends on: a
package that needs it takes a `Permission` from its caller.

```geng
createServer : Permission -> { host : String, port : Int } -> Task ServerError Server
```

Task to initialize a [`Server`](HttpServer#Server), which takes request
bodies up to [`defaultMaxBodyBytes`](#defaultMaxBodyBytes).

```geng
createServerWithOptions : Permission -> { host : String, port : Int, maxBodyBytes : Int } -> Task ServerError Server
```

Task to initialize a [`Server`](HttpServer#Server) with the largest request
body it takes, in bytes. A request whose body is larger is answered
`413 Payload Too Large`, its connection closed, and never delivered: bodies
are read whole into memory, so without a limit one client could exhaust the
server's.

```geng
defaultMaxBodyBytes : Int
```

The largest request body [`createServer`](#createServer) takes: 1 MiB, as
nginx's default. A server that takes uploads names its own with
[`createServerWithOptions`](#createServerWithOptions).

## Requests

```geng
type alias Request =
    { headers : Dict String String, method : Method, body : Bytes, url : Url }
```

An incoming HTTP reqest. Its header names are in lowercase; a header
sent more than once is its first value for one that may appear only once
(`host`, `authorization`, `content-type` and node's others) and its values
joined with `", "` for any other, as node reads them.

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

HTTP request methods.

- implicit instances: Eq Method, Ord Method, Inspect Method

```geng
methodToString : Method -> String
```

String representation of method

```geng
bodyAsString : Request -> Maybe String
```

Get request body as a string.

```geng
bodyFromJson : Decoder a -> Request -> Result Error a
```

Get request body as json.

```geng
requestInfo : Request -> String
```

Get a string representation of the request.

Good for logging.

## Responding to requests

```geng
type Listener
```

A request listener on a server, which delivers requests until it is
[removed](#removeListener).

```geng
onRequest : Server -> Source msg -> (Request -> Response -> msg) -> Task x Listener
```

Deliver every request the server receives into a [`Source`](Source#Source),
each one made a `msg`, with the [`Response`](HttpServer.Response#Response) that
answers it, by the function you give.

The source is yours: many listeners may deliver into one, and closing it is
yours too.

    Task.bracket Source.new Source.close <| \requests ->
        HttpServer.onRequest server requests GotRequest
            |> Task.andThen (\_ -> serve requests)

- ownership: keeps `requestHandler` after it returns
- ownership: may call `requestHandler` more than once

```geng
removeListener : Listener -> Task x {}
```

Stop a listener delivering requests. Removing one twice is not an error.

See [HttpServer.Response](HttpServer.Response) for more details on responding to requests.
