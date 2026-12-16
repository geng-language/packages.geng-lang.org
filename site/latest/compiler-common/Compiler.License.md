## Compiler.License  (compiler-common 0.1.0)

Builds for every target.

A module for working with OSI approved licenses, and `UNLICENSED`.

`UNLICENSED` is what a package not meant to be published says.

```geng
type License
```

An OSI approved license, or `UNLICENSED`.

```geng
bsd3 : License
```

The BSD 3 Clause license.

```geng
unlicensed : License
```

`UNLICENSED`: a package that is not published, and so needs no license,
says this rather than leave the key out, which would be refused. A build
takes it; `geng package validate` refuses it, so it is never published.

```geng
isPublishable : License -> Bool
```

Whether a version of a package with this license may be published: every
license but `UNLICENSED`.

```geng
fromString : String -> Maybe License
```

The [License](#License) an SPDX identifier names, if it is an OSI approved one,
or `UNLICENSED`.

```geng
toString : License -> String
```

`String` representation for a [License](#License).

```geng
toJson : License -> Value
```

JSON Encoder for [License](#License).

```geng
jsonDecoder : Decoder License
```

JSON Decoder for [License](#License).

```geng
findMostSimilar : String -> Array String
```

Find the three most similar licenses to the given `String`. Useful if you have a
mistyped license string and wish to suggest the correct typing.
