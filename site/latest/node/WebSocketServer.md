## WebSocketServer  (node 0.1.0)

Builds for js, wasm only.

Create a WebSocket server that can accept connections and exchange messages.

Connections and their closing arrive in a [`Source`](Source#Source) you read
in a loop, and each connection is read from, written to and closed with
[WebSocketServer.Connection](WebSocketServer.Connection).

## Initialization

```geng
type Permission
```

The permission to start a WebSocket [`Server`](WebSocketServer.Server).

You get this from [`initialize`](WebSocketServer.initialize).

```geng
type Server
```

The WebSocket server.

```geng
type ServerError
    = ServerError { code : String, message : String }
```

Error code and message from node.
Most likely from a failed attempt to start the server (e.g. `EADDRINUSE`).

- implicit instances: Eq ServerError, Ord ServerError, Inspect ServerError

```geng
initialize : Task x Permission
```

Initialize the [`WebSocketServer`](WebSocketServer) module and get permission to create a server.

Only the application may call this, not a package it depends on: a
package that needs it takes a `Permission` from its caller.

```geng
createServer : Permission -> { host : String, port : Int } -> Task ServerError Server
```

Task to create a WebSocket server, with the [`defaultOptions`](#defaultOptions).

    WebSocketServer.createServer permission { host = "0.0.0.0", port = 8080 }
        |> Task.andThen (\server -> serve server)

```geng
type alias Options =
    { allowedOrigins : Array String, maxMessageBytes : Int, maxBufferedBytes : Int }
```

What a server takes:

  - `allowedOrigins`: the origins, besides its own, whose pages may connect,
    each written as a browser sends it (`"https://app.example.org"`). A
    browser names the page's origin in every connection, and sends the
    visitor's cookies whatever the page, so without this check a page on
    any site could act on the server as its visitor. A connection whose
    `Origin` names the host it connected to is the server's own and is
    taken; one with no `Origin` is no browser's and is taken; any other is
    refused with 403.
  - `maxMessageBytes`: the largest message taken. A larger one closes the
    connection with 1009 (message too big).
  - `maxBufferedBytes`: how much may wait on one connection, sent and not yet
    written to a client that does not read, or received and not yet read
    from [`readable`](WebSocketServer.Connection#readable). Past it the
    connection is closed with 1008, and a send fails.

```geng
defaultOptions : Options
```

Only the server's own origin, messages up to 1 MiB, and 16 MiB waiting on a
connection.

```geng
createServerWithOptions : Permission -> { host : String, port : Int } -> Options -> Task ServerError Server
```

Task to create a WebSocket server with its [`Options`](#Options).

## Connections

```geng
type alias Connection =
    Connection
```

An opaque handle representing a single WebSocket client connection.

Use [`connectionId`](WebSocketServer.connectionId) to get a comparable identifier for this connection.

```geng
connectionId : Connection -> Int
```

Get a comparable identifier for a connection.

Useful for storing connections in a `Dict Int Connection`.

```geng
connectionHeaders : Connection -> Dict String String
```

The headers of the request that opened the connection: names in
lowercase, and one sent more than once as `HttpServer` reads it. A server
that checks more than the origin (a cookie, a token) reads it here.

## Events

```geng
type Listener
```

A connection or close listener on a server, which delivers until it is
[removed](#removeListener).

```geng
onConnection : Server -> Source msg -> (Connection -> msg) -> Task x Listener
```

Deliver every new WebSocket client connection on a server into a
[`Source`](Source#Source), made a `msg` by the function you give.

Read incoming messages with
[`WebSocketServer.Connection.readable`](WebSocketServer-Connection#readable)
and send replies with
[`WebSocketServer.Connection.send`](WebSocketServer-Connection#send). The source
is yours: many listeners may deliver into one, and closing it is yours too.

    WebSocketServer.onConnection server events ClientConnected

- ownership: keeps `handler` after it returns
- ownership: may call `handler` more than once

```geng
onClose : Server -> Source msg -> (Connection -> CloseReason -> msg) -> Task x Listener
```

Deliver every connection close on a server into a [`Source`](Source#Source),
made a `msg` by the function you give.

    WebSocketServer.onClose server events ClientDisconnected

- ownership: keeps `handler` after it returns
- ownership: may call `handler` more than once

```geng
removeListener : Listener -> Task x {}
```

Stop a listener delivering. Removing one twice is not an error.

## Message Types

```geng
type Message
    = TextMessage String
    | BinaryMessage Bytes
```

A message received from a WebSocket client.

- implicit instances: Eq Message, Inspect Message

```geng
type alias CloseReason =
    { code : Int, reason : String }
```

The reason a WebSocket connection was closed.
