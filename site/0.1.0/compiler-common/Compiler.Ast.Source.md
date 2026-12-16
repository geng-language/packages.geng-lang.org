## Compiler.Ast.Source  (compiler-common 0.1.0)

Builds for every target.

The Abstract Syntax Tree (AST) of Geng.

```geng
type alias Expression =
    Located Expression_
```

(no comment)

```geng
type Expression_
    = CharLiteral { value : Char, text : String }
    | StringLiteral { value : String, text : String }
    | NumberLiteral Outcome
    | Var { varType : VarType, name : String }
    | VarQual { varType : VarType, qualifier : String, name : String }
    | ArrayLiteral (Array Expression)
    | Record (Array RecordField)
    | Update { record : Expression, newValues : Array RecordField }
    | Operator String
    | Negate Expression
    | Binops { left : Expression, operator : Located String, right : Expression }
    | Lambda { patterns : Array Pattern, body : Expression }
    | Call { fn : Expression, args : Array Expression }
    | Let { defs : Array (Located Def), body : Expression }
    | If { branches : Array IfBranch, elseBranch : Expression }
    | When { expression : Expression, branches : Array WhenBranch }
    | Accessor String
    | Access { expression : Expression, accessor : String }
    | Parens Expression
    | Annotated { expression : Expression, annotation : Type }
    | Meant { reason : Located String, expression : Expression }
```

A character or string literal has its `value`, decoded, and its `text`,
the literal exactly as written, quotes and escapes and a multi-line string's
indentation included, so that a formatter can write it as the author did.
A number keeps its text the same way, in `Number.Outcome`.

- implicit instances: Eq Expression_, Ord Expression_, Inspect Expression_

```geng
type VarType
    = LowVar
    | CapVar
```

(no comment)

- implicit instances: Eq VarType, Ord VarType, Inspect VarType

```geng
type alias IfBranch =
    { test : Expression, body : Expression }
```

(no comment)

```geng
type alias WhenBranch =
    { pattern : Pattern, body : Expression }
```

(no comment)

```geng
type alias RecordField =
    { field : Located String, value : Expression }
```

(no comment)

```geng
type Def
    = Define DefineRecord
    | Destruct { pattern : Pattern, body : Expression }
```

(no comment)

- implicit instances: Eq Def, Ord Def, Inspect Def

```geng
type alias DefineRecord =
    { name : Located String, args : Array Pattern, body : Expression, typeSignature : Maybe Annotation }
```

(no comment)

```geng
type alias Pattern =
    Located Pattern_
```

(no comment)

```geng
type Pattern_
    = PAnything String
    | PVar String
    | PRecord (Array PRecordField)
    | PAlias { pattern : Pattern, name : Located String }
    | PCtor { name : Located String, arg : Maybe Pattern }
    | PCtorQual { varRegion : Region, module_ : String, name : String, arg : Maybe Pattern }
    | PArray (Array Pattern)
    | PChr { value : Char, text : String }
    | PStr { value : String, text : String }
    | PInt { text : String, isHex : Bool }
```

(no comment)

- implicit instances: Eq Pattern_, Ord Pattern_, Inspect Pattern_

```geng
type alias PRecordField =
    { field : Located String, pattern : Maybe Pattern }
```

(no comment)

```geng
type alias Type =
    Located Type_
```

(no comment)

```geng
type Type_
    = TLambda { from : Type, to : Type }
    | TVar String
    | TType { name : Located String, args : Array Type }
    | TTypeQual { varRegion : Region, qualifier : String, name : String, args : Array Type }
    | TRecord { fields : Array TRecordField, extending : Maybe (Located String) }
    | TParens Type
    | TNamed { takenAt : Maybe Position, name : Located String, type_ : Type, refinement : Maybe Refinement }
```

`TNamed` is `(name : Type)` or `(name : Type where predicate)`, a named and
perhaps refined argument or result. Its
predicate is an ordinary expression, read by the type parser's own grammar.
`takenAt` is where `taken` starts when it is written before the name,
`(taken b : Builder a)`: the function takes the argument's
value.

- implicit instances: Eq Type_, Ord Type_, Inspect Type_

```geng
type alias TRecordField =
    { field : Located String, signature : Type, refinement : Maybe Refinement }
```

A record type's field. Its `refinement` is the predicate written after its
type, `index : Int where index < Array.length items`, which may name the
record's other fields.

```geng
type alias Refinement =
    { whereAt : Position, predicate : Expression }
```

A refinement: its predicate, and where its `where` is, which a formatter
needs so that a comment written before the keyword stays before it.

```geng
type alias Annotation =
    { constraints : Array Constraint, contextClose : Maybe Position, type_ : Type }
```

A type, and the constraints qualifying it.

A constraint is not part of a type, it qualifies one, so it lives beside the
`Type` rather than inside `Type_`. An empty `constraints` array is the only way
to say "unqualified": there is no empty context to confuse it with, because
`() =>` does not parse.

```geng
type alias Constraint =
    { qualifier : Maybe String, class : Located String, var : Located String }
```

A class applied to a type variable, and only to a variable: `Eq a` is a
constraint and `Eq (Array a)` is an instance head.

```geng
type alias Alias =
    { name : Located String, vars : Array (Located String), type_ : Type }
```

(no comment)

```geng
type alias Union =
    { name : Located String, vars : Array (Located String), variants : Array (Located UnionVariant), derives : Array (Located String), affine : Bool, keyword : Position }
```

`keyword` is where `type` starts. Without `@derive` or `@affine` that is
where the declaration does; with one, the declaration starts at the `@` and the
keyword can be any number of rows below, past comments, so it is recorded.
`affine` is whether the type is declared `@affine`.

```geng
type alias UnionVariant =
    { doc : Maybe (Located String), name : Located String, payload : Maybe Type }
```

A variant: its doc comment, if it has one (its text without `{-|` and
`-}`), its name and its argument.

```geng
type alias Value =
    { name : Located String, capability : Bool, inline : Bool, measure : Bool, candidate : Bool, signature : Maybe { start : Position, constraints : Array Constraint, contextClose : Maybe Position, type_ : Located Type_ }, args : Array Pattern, body : Expression }
```

(no comment)

```geng
type alias Class =
    { name : Located String, var : Located String, methods : Array (Located ClassMethod) }
```

`class Eq a where` and the annotations under it.

Methods are annotations and nothing else. A default implementation would be a
decision the language has not taken, and there is no shape here to put one in.

```geng
type alias ClassMethod =
    { doc : Maybe (Located String), name : Located String, signature : Annotation }
```

(no comment)

```geng
type alias Instance =
    { constraints : Array Constraint, contextClose : Maybe Position, head : Type, methods : Array (Located DefineRecord) }
```

`instance Eq a => Eq (Array a) where` and the definitions under it.

The head is kept as the `Type` it was written as rather than split into a class
and an argument: `Eq (Array a)` is a type expression whether or not `Eq` names
a class, and whether it does is a question for the environment.

Methods take no annotation of their own — the class already gave each one a
type.

```geng
type alias Prim =
    { name : Located String, primName : Located String, signature : Type }
```

`@prim("i32_add")` and the annotation under it.

A primitive declaration is an annotation with no equation: what it is bound to
is the primitive the attribute names, so there is nothing to write on a second
line. The signature is a `Type` and not an `Annotation` because a primitive is
never constrained -- `@prim("i32_add") add : Num a => a -> a -> a` is not a
type error to be caught later, it is a sentence the language does not have.

```geng
type alias Extern =
    { name : Located String, impls : Array ExternImpl, signature : Type, definition : Maybe { name : Located String, args : Array Pattern, body : Expression } }
```

`@extern(js, "geng_time", "now")` rows and the annotation under them.

Like a primitive, the attributes are what it is bound to, and the signature is
a `Type` and never constrained. Which languages exist and how many names each
takes is the compiler's check, not the parser's, so any language and any number
of names parse here.

`definition` is the declaration's Geng body, when it has one: an equation of the same name on the line after the
annotation, which a backend with no row for its language compiles.

```geng
type alias ExternImpl =
    { at : Position, pure : Bool, language : Located String, names : Array (Located String) }
```

One attribute row: `@extern` or `@externPure`, a language, and its names.
`at` is where its `@` is, which a comment inside the parentheses can put rows
above the language.

```geng
type alias Module =
    { name : Located String, exports : Exposing, docs : Maybe (Located String), imports : Array (Located Import), values : Array (ModuleDeclaration Value), classes : Array (ModuleDeclaration Class), instances : Array (ModuleDeclaration Instance), unions : Array (ModuleDeclaration Union), aliases : Array (ModuleDeclaration Alias), prims : Array (ModuleDeclaration Prim), externs : Array (ModuleDeclaration Extern), binops : Array (Located Infix) }
```

(no comment)

```geng
type alias ModuleDeclaration v =
    Located { docs : Maybe (Located String), value : v }
```

(no comment)

```geng
type Exposing
    = Open
    | Explicit (Array Exposed)
```

(no comment)

- implicit instances: Eq Exposing, Ord Exposing, Inspect Exposing

```geng
type Exposed
    = ExposedLower (Located String)
    | ExposedUpper { name : Located String, privacy : Privacy }
    | ExposedOperator (Located String)
```

(no comment)

- implicit instances: Eq Exposed, Ord Exposed, Inspect Exposed

```geng
type Privacy
    = Public
    | Private
```

(no comment)

- implicit instances: Eq Privacy, Ord Privacy, Inspect Privacy

```geng
type alias Import =
    { module_ : Located String, alias : Maybe String, expose : Exposing }
```

(no comment)

```geng
type alias Infix =
    { fn : String, symbol : String, associativity : BinopAssociativity, precedence : Int }
```

(no comment)

```geng
type BinopAssociativity
    = OpALeft
    | OpANone
    | OpARight
```

(no comment)

- implicit instances: Eq BinopAssociativity, Ord BinopAssociativity, Inspect BinopAssociativity
