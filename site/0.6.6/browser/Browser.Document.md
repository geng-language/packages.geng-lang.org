## Browser.Document  (browser 0.1.0)

Builds for js, wasm only.

The page as a whole: its title, and the language it is written in.

```geng
setTitle : String -> Task x {}
```

Set the page's title, which the browser shows on its tab and in its
history, and a screen reader reads when the page is opened. A program that
shows a room, a document or a count of new messages says so here:

    Browser.Document.setTitle ("Room " ++ code ++ " · Story Point Saloon")

```geng
setLanguage : String -> Task x {}
```

Set the language the page is written in, as a language tag (`ko`,
`pt-BR`): the `lang` of its `<html>`. A screen reader reads the page in that
language's voice, the browser hyphenates and offers to translate by it, and
CSS's `:lang()` matches it. A program that lets the reader choose a language
sets it whenever the choice changes.
