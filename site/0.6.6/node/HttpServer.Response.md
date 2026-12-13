## HttpServer.Response  (node 6.1.3)

Builds for js, wasm only.

Build up a response and send it.

Usually this will look something like this, in the loop that reads the
[`Source`](Source#Source) you [listened](HttpServer.onRequest) with, when it
gives you a `GotRequest` msg:

    GotRequest req res ->
        res
            |> Response.setHeader "Content-type" "text/html"
            |> Response.setBody ("<html>Hello there!</html>")
            |> Response.send

```geng
type alias Response =
    Response
```

An HTTP response.

```geng
send : Response -> Task x {}
```

Send a response. The status, the headers and the body are written and the
response is ended when the task runs.

```geng
setBody : String -> Response -> Response
```

Alias for [`setBodyAsString`](#setBodyAsString).

```geng
setBodyAsBytes : Bytes -> Response -> Response
```

Set the body of the response to some bytes.

```geng
setBodyAsString : String -> Response -> Response
```

Set the body of the response to a string.

```geng
setHeader : String -> String -> Response -> Response
```

Set a header on a response, replacing any values it already has. Header
names are case-insensitive, so `"Content-Type"` and `"content-type"` are the
same header.

```geng
appendHeader : String -> String -> Response -> Response
```

Add a value to a header, which is sent as a line of its own after the ones
the header already has. This is how a response sets more than one cookie, since
`set-cookie` lines cannot be joined. Header names are case-insensitive, as in
[`setHeader`](#setHeader).

```geng
setStatus : Int -> Response -> Response
```

Set the HTTP status code on a response.
