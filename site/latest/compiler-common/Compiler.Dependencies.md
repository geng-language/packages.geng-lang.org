## Compiler.Dependencies  (compiler-common 0.1.0)

Builds for every target.

Minimal version selection: which version of each package a project is built
with.

A dependency is a range, `1.2.0 <= v < 2.0.0`, and the version a range asks for
is its lower bound. Every package that can be reached from the project is given
the highest version anything reaching it asks for. That is Go's rule, and it has
three properties a solver that searches for the newest compatible versions does
not: it never backtracks, the same manifests always give the same answer whether
or not a lock file exists, and a new release of a package changes nothing until
someone raises a lower bound to it.

The answer is found in three steps, and the loading between them is the
caller's, since it is the part that reads files and talks to git:

1.  [wanted](#wanted) says which versions to load next. The caller loads each
    one's manifest and adds it to the graph, until nothing more is wanted.
2.  [select](#select) chooses a version of each package, and leaves out a
    package that only a version not chosen required.
3.  [check](#check) says which ranges the choice falls outside of, since a
    range's upper bound is not something the choice looks at.

A package can be **pinned**: a `[sources]` entry says where it is, and the
version is whatever its manifest says. A pinned package is loaded at that
version only, and a range that does not contain it is a conflict like any other.

```geng
type alias Node =
    { name : String, version : SemanticVersion, dependencies : Dict String SemanticVersionRange }
```

One version of one package, and what its manifest requires.

```geng
type alias Graph =
    { root : Dict String SemanticVersionRange, pinned : Dict String SemanticVersion, nodes : Array Node }
```

Everything known: the root's requirements, the pinned packages' versions, and
every version loaded so far.

```geng
wanted : Graph -> Array { name : String, version : SemanticVersion }
```

The versions a requirement in the graph asks for that are not loaded yet,
without repeats and in order of name and then version.

A requirement asks for its range's lower bound, or for the pinned version.
Every loaded version's requirements count, including one that will not be
chosen: a version is read before anything knows it will be passed over, and
leaving its requirements out would make the answer depend on the order things
were loaded in.

```geng
select : Graph -> Dict String SemanticVersion
```

The version each package is built with, once nothing more is
[wanted](#wanted): the pinned version, or else the highest version loaded.

Only the packages the root reaches through the chosen versions are in the
answer. A package that a passed-over version required, and nothing chosen does,
is not built.

```geng
type alias Conflict =
    { name : String, selected : SemanticVersion, range : SemanticVersionRange, requiredBy : Maybe { name : String, version : SemanticVersion }, chosenBecause : Because }
```

A range the selection falls outside of: the package, the version chosen, who
asked for the range, and why that version was chosen.

`requiredBy` is `Nothing` for the root. `chosenBecause` is the requirement whose
lower bound the chosen version is: `Pinned` when `[sources]` gave the version,
`AskedByRoot` when the root asked for it, and `AskedBy` a loaded version
otherwise, the first in order of name and version.

```geng
type Because
    = Pinned
    | AskedByRoot
    | AskedBy { name : String, version : SemanticVersion }
```

Why a version was chosen. See [Conflict](#Conflict).

- implicit instances: Eq Because, Ord Because, Inspect Because

```geng
check : Graph -> Dict String SemanticVersion -> Array Conflict
```

Every range in the root and in a chosen version that does not contain the
version chosen, in order of the package and then of who asked. An empty array
means the selection builds.
