## WebSocket  (browser 0.1.0)

Builds for js, wasm only.

A WebSocket client. A connection is a listener: `connect` is started by
`Command.listen`, and `Command.remove` closes it.

    Command.listen
        (WebSocket.connect "wss://example.com/live"
            { onOpen = Opened
            , onMessage = Received
            , onClose = Closed
            }
        )
        Connecting

The program is handed the connection when it opens, and sends with it from
then on, so there is no sending into a connection that is not open yet.

Every connection ends with one `onClose`, whether the server closed it, the
network failed, or the browser refused the URL (a `Close` with code 1006, as
for a connection that failed), unless the program removed it first: after
`Command.remove`, nothing more arrives.

Messages are text; a binary message is not delivered.

```geng
type WebSocket
```

An open connection.

```geng
connect : String -> Events msg -> Source msg -> Task x Listener
```

Open a connection to the URL, for `Command.listen`.

```geng
send : WebSocket -> String -> Task x {}
```

Send a text message. One sent after the connection has closed is dropped,
as the browser's own `send` drops it: the `onClose` the program is about to
get, or has had, says so.

```geng
type alias Events msg =
    { onOpen : WebSocket -> msg, onMessage : String -> msg, onClose : Close -> msg }
```

What a connection's events become.

```geng
type alias Close =
    { code : Int, reason : String, clean : Bool }
```

How a connection ended: the close frame's code and reason, and whether the
closing handshake finished (`wasClean`). A connection that failed has code
1006 and is not clean.
