## Crypto  (crypto 0.1.0)

Builds for js, wasm only.

This module gives access to various cryptographic functions provided by the Web 
Crypto API.

In addition to supporting generating random values and [UUIDs](#randomUuidV4), this 
module supports the following algorithms and operations:

- RSA-OAEP - [Encryption](#encryptWithRsaOaep) and [decryption](#decryptWithRsaOaep)
- AES-CTR - [Encryption](#encryptWithAesCtr) and [decryption](#decryptWithAesCtr)
- AES-CBC - [Encryption](#encryptWithAesCbc) and [decryption](#decryptWithAesCbc)
- AES-GCM - [Encryption](#encryptWithAesGcm) and [decryption](#decryptWithAesGcm)
- RSA-SSAPKCS1v1.5 - [Signing](#signWithRsaSsaPkcs1V1_5) and [verifying](#verifyWithRsaSsaPkcs1V1_5)
- RSA-PSS - [Signing](#signWithRsaPss) and [verifying](#verifyWithRsaPss)
- ECDSA - [Signing](#signWithEcdsa) and [verifying](#verifyWithEcdsa)
- Ed25519 - [Signing](#signWithEd25519) and [verifying](#verifyWithEd25519)
- HMAC - [Signing](#signWithHmac) and [verifying](#verifyWithHmac)
- SHA - [Digest](#digest)
- PBKDF2 - [Derive bits](#deriveBitsWithPbkdf2) for password hashing

All of the above algorithms also have appropriate key generation, import, and
export functions.

## Secure Context

Many functions in this module must be run in a secure context to operate safely
and correctly. Before you use any functions, it's likely that you'll need to obtain
and store the SecureContext value in your model.

```geng
type SecureContext
```

Represents the platform being considered secure. This type can be generated using the 
`getSecureContext` function and is required for some functions to be run in this package.

```geng
getSecureContext : Task {} SecureContext
```

A `Task` that succeeds with `SecureContext` if the code is being run in a 
secure context. If this `Task` fails, most of the functions within this module
will not be able to run.

While running this function on the `node` platform, it should succeed unless you
are running a version of `node` that does not support the Web Crypto APIs.

While running this function on the `browser` platform, it will succeed if the
application being run is [considered as being in a secure context](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts).

## Generate Random Values

Generate random values of 8, 16, or 32 bits long (signed and unsigned).

All functions for generating random values take an `Int` as the single parameter. 
This value is clamped to a minimum of `0` and a maximum of however many values can
be generated.

The maximum number of values that can be generated depends on the amount of bytes
the values you're generating are. 65536 is the maximum number of bytes that can be
generated. For example, when using `getRandomInt16Values`, each value is 16 bits 
(or 2 bytes), so the maximum number of values that `getRandomInt16Values` can generate
is 32768 values.

```geng
getRandomInt8Values : Int -> Task x Bytes
```

Get some `Bytes` of random, signed, 8-bit values equal to the length of the passed `Int`
with a maximum of 65536 values.

```geng
getRandomUInt8Values : Int -> Task x Bytes
```

Get some `Bytes` of random, unsigned, 8-bit values equal to the length of the passed `Int`
with a maximum of 65536 values.

```geng
getRandomInt16Values : Int -> Task x Bytes
```

Get some `Bytes` of random, signed, 16-bit values equal to the length of the passed `Int`.
with a maximum of 32768 values.

```geng
getRandomUInt16Values : Int -> Task x Bytes
```

Get some `Bytes` of random, unsigned, 16-bit values equal to the length of the passed `Int`.
with a maximum of 32768 values.

```geng
getRandomInt32Values : Int -> Task x Bytes
```

Get some `Bytes` of random, signed, 32-bit values equal to the length of the passed `Int`
with a maximum of 16384 values.

```geng
getRandomUInt32Values : Int -> Task x Bytes
```

Get some `Bytes` of random, unsigned, 32-bit values equal to the length of the passed `Int`
with a maximum of 16384 values.

## Generate Random UUIDs

```geng
randomUuidV4 : SecureContext -> Task x String
```

Generate a random UUID using the UUID v4 algorithm.

## Encryption & Decryption

Encrypt and decrypt values. Each operation requires a specific key for the algorithm
being used. You can learn more about key generation in the "Key Generation" section of
this module.

### Encrypt & decrypt with the RSA-OAEP algorithm

Encrypt and decrypt `Bytes` with the RSA-OAEP (Rivest-Shamir-Adleman Optimal Asymmetric 
Encryption Padding) algorithm. These functions require an RSA-OAEP key pair. You can 
generate one with the [`generateRsaOaepKeyPair`](#generateRsaOaepKeyPair) function.

```geng
type alias RsaOaepParams =
    { label : Maybe Bytes }
```

The parameters needed to encrypt or decrypt with the RSA-OAEP algorithm. There's only
one parameter: a `label` consisting of some `Bytes`. The label is completely optional and 
passing `Nothing` will not make the operation less secure.

```geng
encryptWithRsaOaep : RsaOaepParams -> PublicKey RsaOaepKey RsaKeyParams -> Bytes -> Task x Bytes
```

Encrypt some `Bytes` with a `PublicKey RsaOaepKey`. You can generate the apporpriate
key with the [`generateRsaOaepKeyPair`](#generateRsaOaepKeyPair) function.

```geng
type RsaOaepDecryptionError
    = RsaOaepDecryptionError
```

Errors that can happen when decrypting `Bytes` using the [`decryptWithRsaOaep`](#decryptWithRsaOaep) function.
There are two cases where the function can fail:

- The `label` used to encrypt the data does not match the label used when decrypting the data
- The decryption algorithm fails due to the passed `Bytes` not being suitable for decryption (for whatever reason)

- implicit instances: Eq RsaOaepDecryptionError, Ord RsaOaepDecryptionError, Inspect RsaOaepDecryptionError

```geng
decryptWithRsaOaep : RsaOaepParams -> PrivateKey RsaOaepKey RsaKeyParams -> Bytes -> Task RsaOaepDecryptionError Bytes
```

Decrypt some `Bytes` with a `PrivateKey RsaOaepKey`. You can generate the apporpriate key with the 
[`generateRsaOaepKeyPair`](#generateRsaOaepKeyPair) function.

### Encrypt & decrypt with the AES-CTR algorithm

Encrypt and decrypt `Bytes` with the AES-CTR (Advanced Encryption Standard - Counter Mode) 
algorithm. These functions require an AES-CTR key. You can generate one with the 
[`generateAesCtrKey`](#generateAesCtrKey) function.

```geng
type alias AesCtrParams =
    { counter : Bytes, length : Int }
```

Required paramaters to encrypt and decrypt values with the AES-CTR algorithm.

- `counter` must be exactly 16 bytes, or else encryption and decryption will fail.
- `length` must be between 1 and 128. If provided an `Int` that is below or above that
range, it will be clamped to prevent the operation from failing.

```geng
type AesCtrEncryptionError
    = AesCtrEncryptionError
    | AesCtrEncryptionErrorCounterTooLong
```

Errors that can happen when encrypting using the [`encryptWithAesCtr`](#encryptWithAesCtr) 
function. There are two cases where this function can fail:

- When the passed `counter` in `AesCtrParams` is greater or less than than the required 16 bytes.
This is captured by `AesCtrEncryptionErrorCounterTooLong`.
- Any unknown or unexpected errors are captured with `AesCtrEncryptionError`.

- implicit instances: Eq AesCtrEncryptionError, Ord AesCtrEncryptionError, Inspect AesCtrEncryptionError

```geng
encryptWithAesCtr : AesCtrParams -> Key AesCtrKey AesKeyParams -> Bytes -> Task AesCtrEncryptionError Bytes
```

Encrypt some Bytes with a `Key AesCtrKey`. You can generate the apporpriate key 
with the [`generateAesCtrKey`](#generateAesCtrKey) function.

```geng
type AesCtrDecryptionError
    = AesCtrDecryptionError
    | AesCtrDecryptionErrorCounterTooLong
```

Errors that can happen when decrypting `Bytes` using the [`decryptWithAesCtr`](#decryptWithAesCtr) function.
There are a few cases where this function can fail:

- The passed `Bytes` are unable to be decrypted for whatever reason. This is captured by `AesCtrDecryptionError`.
- When the passed `counter` in `AesCtrParams` is greater or less than than the required 16 bytes. This is captured
by `AesCtrDecryptionErrorCounterTooLong`
- Any unknown or unexpected errors are captured by `AesCtrDecryptionError`.

- implicit instances: Eq AesCtrDecryptionError, Ord AesCtrDecryptionError, Inspect AesCtrDecryptionError

```geng
decryptWithAesCtr : AesCtrParams -> Key AesCtrKey AesKeyParams -> Bytes -> Task AesCtrDecryptionError Bytes
```

Decrypt some Bytes with a `Key AesCtrKey`. You can generate the apporpriate key 
with the [`generateAesCtrKey`](#generateAesCtrKey) function.

### Encrypt & decrypt with the AES-CBC algorithm

Encrypt and decrypt `Bytes` with the AES-CBC (Advanced Encryption Standard - Cipher Block 
Chaining) algorithm. These functions require an AES-CBC key. You can generate one with the 
[`generateAesCbcKey`](#generateAesCbcKey) function.

```geng
type alias AesCbcParams =
    { iv : Bytes }
```

Required paramaters to encrypt and decrypt values with the AES-CBC algorithm.

- `iv` should be exactly 16 bytes. These bytes should be random, but do not need to
be secret.

```geng
type AesCbcEncryptionError
    = AesCbcEncryptionErrorIvTooLong
    | AesCbcEncryptionError
```

Errors that can happen when encrypting `Bytes` using the [`encryptWithAesCbc`](#encryptWithAesCbc)
function. There are a few cases where this function can fail:

- The passed `Bytes` are unable to be decrypted for whatever reason. This is captured by 
`AesCbcDecryptionError`.
- When the passed `iv` in `AesCtrParams` is greater or less than than the required 16 bytes. 
This is captured by `AesCbcEncryptionErrorIvTooLong`
- Any unknown or unexpected errors are captured by `AesCbcDecryptionError`.

- implicit instances: Eq AesCbcEncryptionError, Ord AesCbcEncryptionError, Inspect AesCbcEncryptionError

```geng
encryptWithAesCbc : AesCbcParams -> Key AesCbcKey AesKeyParams -> Bytes -> Task AesCbcEncryptionError Bytes
```

Encrypt some Bytes with a `Key AesCbcKey`. You can generate the apporpriate key 
with the [`generateAesCbcKey`](#generateAesCbcKey) function.

```geng
type AesCbcDecryptionError
    = AesCtrDecryptionErrorIvTooLong
    | AesCbcDecryptionError
```

Errors that can happen when decrypting `Bytes` using the [`decryptWithAesCbc`](#decryptWithAesCbc) 
function. There are a few cases where this function can fail:

- The passed `Bytes` are unable to be decrypted for whatever reason. This is captured by 
`AesCbcDecryptionError`.
- When the passed `iv` in `AesCbcParams` is greater or less than than the required 16 bytes. This is 
captured by `AesCtrDecryptionErrorIvTooLong`
- Any unknown or unexpected errors are captured by `AesCtrDecryptionError`.

- implicit instances: Eq AesCbcDecryptionError, Ord AesCbcDecryptionError, Inspect AesCbcDecryptionError

```geng
decryptWithAesCbc : AesCbcParams -> Key AesCbcKey AesKeyParams -> Bytes -> Task AesCbcDecryptionError Bytes
```

Decrypt some `Bytes` with a `Key AesCbcKey`. You can generate the apporpriate key with the 
[`generateAesCbcKey`](#generateAesCbcKey) function.

It's important to use the same `iv` value when encrypting and decrypting. Using a different `iv` 
value will succeed, but the resulting `Bytes` will not match the `Bytes` originally encrypted.

### Encrypt & decrypt with the AES-GCM algorithm

Encrypt and decrypt `Bytes` with the AES-GCM (Advanced Encryption Standard - Galois/Counter Mode)
algorithm. These functions require an AES-GCM key. You can generate one with the 
[`generateAesGcmKey`](#generateAesGcmKey) function.

```geng
type alias AesGcmParams =
    { iv : Bytes, additionalData : Maybe Bytes, tagLength : Maybe AesGcmTagLength }
```

Required paramaters to encrypt and decrypt values with the AES-GCM algorithm.

- `iv` needs to be be greater than 12 bytes, but less than 128 bytes. The recommended 
length is 12 bytes.
- `additionalData` is completely optional data that is not encrypted, but will be
a part of the completed, encrypted, `Bytes`. If provided when encrypting data, the
same value must be provided when decrypting it or else the operation will fail.
- `tagLength` is optional and defaults to `AesTagLength128`, which is recommended.
You can find more information about this on the 
[Web Crypto API docs](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams#taglength).

```geng
type AesGcmTagLength
    = AesGcmTagLength96
    | AesGcmTagLength104
    | AesGcmTagLength112
    | AesGcmTagLength120
    | AesGcmTagLength128
```

The set of allowed tag lengths for the AES-GCM algorithm.

- implicit instances: Eq AesGcmTagLength, Ord AesGcmTagLength, Inspect AesGcmTagLength

```geng
type AesGcmEncryptionError
    = AesGcmEncryptionErrorInvalidIvByteLegth
    | AesGcmEncryptionError
```

Errors that can happen when encrypting `Bytes` using the [`encryptWithAesGcm`](#encryptWithAesGcm)
function. There are a few cases where this function can fail:

- When the passed `iv` in `AesGcmParams` is longer or shorter than required. This is captured by 
`AesGcmEncryptionErrorInvalidIvByteLegth`.
- Any unknown or unexpected errors are captured with `AesCtrEncryptionError`.

- implicit instances: Eq AesGcmEncryptionError, Ord AesGcmEncryptionError, Inspect AesGcmEncryptionError

```geng
encryptWithAesGcm : AesGcmParams -> Key AesGcmKey AesKeyParams -> Bytes -> Task AesGcmEncryptionError Bytes
```

Encrypt some `Bytes` with a `Key AesGcmKey`. You can generate the apporpriate
key with the [`generateAesGcmKey`](#generateAesGcmKey) function.

```geng
type AesGcmDecryptionError
    = AesGcmDecryptionErrorInvalidIvByteLegth
    | AesGcmDecryptionError
```

Errors that can happen when decrypting `Bytes` using the [`decryptWithAesGcm`](#decryptWithAesGcm)
function. There are a few cases where this function can fail:

- The passed `Bytes` are unable to be decrypted for whatever reason. This is captured by 
`AesGcmDecryptionError`.
- When the passed `iv` in `AesGcmParams` is longer or shorter than required. This is captured by 
`AesGcmDecryptionErrorInvalidIvByteLegth`.
- If the passed `iv` for encrypting the data does not match the `iv` being used to decrypt the data.
This is captured with `AesCtrDecryptionError`.
- Any unknown or unexpected errors are captured with `AesCtrDecryptionError`.

- implicit instances: Eq AesGcmDecryptionError, Ord AesGcmDecryptionError, Inspect AesGcmDecryptionError

```geng
decryptWithAesGcm : AesGcmParams -> Key AesGcmKey AesKeyParams -> Bytes -> Task AesGcmDecryptionError Bytes
```

Decrypt some `Bytes` with a `Key AesGcmKey`. You can generate the apporpriate
key with the [`generateAesGcmKey`](#generateAesGcmKey) function.

## Signing & Verifying

Sign and verify values. Each operation requires a specific key for the algorithm being used. You can 
learn more about key generation in the "Key Generation" section of this module.

```geng
type alias Signature =
    Bytes
```

A handy alias for differentiating between artibrary `Bytes` and the `Bytes` of a generated
signature (using a signing function).

### Sign & verify with the RSASSA-PKCS1-v1_5 algorithm

Sign and verify some `Bytes` with the RSASSA-PKCS1-v1_5 (Rivest, Shamir, and Adleman Signature Scheme 
with Appendix ...) algorithm. These functions require an RSASSA-PKCS1-v1_5 key. You can generate one 
with the [`generateRsaSsaPkcs1V1_5KeyPair`](#generateRsaSsaPkcs1V1_5KeyPair) function.

```geng
signWithRsaSsaPkcs1V1_5 : PrivateKey RsaSsaPkcs1V1_5Key RsaKeyParams -> Bytes -> Task x Signature
```

Sign some `Bytes` with the RSA-SSAPKCS1v1.5 algorithm. This produces a `Signature` (which 
is just some `Bytes`). The `Signature` can be used with the cooresponding verification function 
to verify that the passed `Bytes` were signed with the passed key.

```geng
verifyWithRsaSsaPkcs1V1_5 : PublicKey RsaSsaPkcs1V1_5Key RsaKeyParams -> Signature -> Bytes -> Task {} Bytes
```

Verify that some `Bytes` were signed with the passed `Signature` with the 
RSA-SSAPKCS1v1.5 algorithm.

The `Task` succeeds with the verified `Bytes` if the passed signature is valid and 
fails otherwise.

### Sign & verify with the RSA-PSS algorithm

Sign and verify some `Bytes` with the RSA-PSS (Rivest, Shamir, and Adleman - Probabilistic Signature 
Scheme) algorithm. These functions require an RSA-PSS key. You can generate one with the 
[`generateRsaPssKeyPair`](#generateRsaPssKeyPair) function.

```geng
type alias RsaPssParams =
    { salt : Int }
```

The parameters needed to sign or verify with the RSA-PSS algorithm.

```geng
type RsaPssSigningError
    = RsaPssSigningErrorInvalidSalt
    | RsaPssSigningError
```

Errors that can happen when signing using the [`signWithRsaPss`](#signWithRsaPss) function. There are 
a few cases where this function can fail:

- If the passed `salt` as part of the `RsaPssParams` is not equal to or less than the amount of bytes of 
the `DigestAlgorithm` that was used to generate the key. For example, if  the `RsaPssKey` was generated 
with SHA-256, the maximum number for the `salt` value must be 32 or less. This is captured by
`RsaPssSigningErrorInvalidSalt`.
- Any unknown or unexpected errors are captured with `RsaPssSigningError`.

- implicit instances: Eq RsaPssSigningError, Ord RsaPssSigningError, Inspect RsaPssSigningError

```geng
signWithRsaPss : RsaPssParams -> PrivateKey RsaPssKey RsaKeyParams -> Bytes -> Task RsaPssSigningError Signature
```

Sign some `Bytes` with the RSA-PSS algorithm. This produces a `Signature` (which 
is just some `Bytes`). The `Signature` can be used with the cooresponding verification function 
to verify that the passed `Bytes` were signed with the passed key.

```geng
verifyWithRsaPss : RsaPssParams -> PublicKey RsaPssKey RsaKeyParams -> Signature -> Bytes -> Task {} Bytes
```

Verify that some `Bytes` were signed with the passed `Signature` with the 
RSA-PSS algorithm.

The `Task` succeeds with the verified `Bytes` if the passed signature is valid and 
fails otherwise.

### Sign & verify with the ECDSA algorithm

Sign and verify some `Bytes` with the ECDSA (Elliptic Curve Digital Signature Algorithm) algorithm. 
These functions require an RSA-PSS key. You can generate one with the
[`generateEcdsaKeyPair`](#generateEcdsaKeyPair) function.

```geng
signWithEcdsa : DigestAlgorithm -> PrivateKey EcdsaKey EcKeyParams -> Bytes -> Task x Signature
```

Sign some `Bytes` with the ECDSA algorithm. This produces a `Signature` (which 
is just some `Bytes`). The `Signature` can be used with the cooresponding verification function 
to verify that the passed `Bytes` were signed with the passed key.

The returned `Task` should not fail. If it does, please file a ticket!

```geng
verifyWithEcdsa : DigestAlgorithm -> PublicKey EcdsaKey EcKeyParams -> Signature -> Bytes -> Task {} Bytes
```

Verify that some `Bytes` were signed with the passed `Signature` with the 
ECDSA algorithm.

The `Task` succeeds with the verified `Bytes` if the passed signature is valid and 
fails otherwise.

### Sign & verify with the Ed25519 algorithm

Sign and verify some `Bytes` with the Ed25519 algorithm. These functions require an Ed25519 key.
You can generate one with the [`generateEd25519KeyPair`](#generateEd25519KeyPair) function.

```geng
signWithEd25519 : PrivateKey Ed25519Key {} -> Bytes -> Task x Signature
```

Sign some `Bytes` with the Ed25519 algorithm. This produces a `Signature`
(which is just some `Bytes`). The `Signature` can be used with the
corresponding verification function to verify that the passed `Bytes` were
signed with the passed key.

The returned `Task` should not fail. If it does, please file a ticket!

```geng
verifyWithEd25519 : PublicKey Ed25519Key {} -> Signature -> Bytes -> Task {} Bytes
```

Verify that some `Bytes` were signed with the passed `Signature` with the
Ed25519 algorithm.

The `Task` succeeds with the verified `Bytes` if the passed signature is valid
and fails otherwise.

### Sign & verify with the HMAC algorithm

Sign and verify some `Bytes` with the HMAC (Hash-Based Message Authentication Code) algorithm. 
These functions require an RSA-PSS key. You can generate one with the
[`generateEcdsaKeyPair`](#generateEcdsaKeyPair) function.

```geng
signWithHmac : Key HmacKey HmacKeyParams -> Bytes -> Task x Signature
```

Sign some `Bytes` with the HMAC algorithm. This produces a `Signature` (which 
is just some `Bytes`). The `Signature` can be used with the cooresponding verification function 
to verify that the passed `Bytes` were signed with the passed key.

The returned `Task` should not fail. If it does, please file a ticket!

```geng
verifyWithHmac : Key HmacKey HmacKeyParams -> Signature -> Bytes -> Task {} Bytes
```

Verify that some `Bytes` were signed with the passed `Signature` with the
HMAC algorithm.

The `Task` succeeds with the verified `Bytes` if the passed signature is valid and 
fails otherwise.

## Digest

```geng
type DigestAlgorithm
    = Sha256
    | Sha384
    | Sha512
```

Supported algorithms suitable for digesting data.

Note: The algorithm `SHA1` is supported by the WebCrypto API, but not available 
in this package due to known security vunerabilities.

- implicit instances: Eq DigestAlgorithm, Ord DigestAlgorithm, Inspect DigestAlgorithm

```geng
digest : SecureContext -> DigestAlgorithm -> Bytes -> Task x Bytes
```

Take some `Bytes` and create a hash from them using the passed `DigestAlgorithm`.
This operation should always succeed.

## Generate Keys

Generate, import, and export keys for completing cryptographic operations.

```geng
type Key key keyData
```

A generated key.

```geng
type PublicKey a b
```

A public key that is used for encrypting and verifying values. This key type, 
as the name suggests, can be exposed publicly and is safe to transport across the network.

```geng
type PrivateKey a b
```

A private key that is used for decrypting and signing values. This key should 
be protected and not revealed to any system outside of your application.

```geng
type alias KeyPair a b =
    { publicKey : PublicKey a b, privateKey : PrivateKey a b }
```

A set of public and private keys created by some key generation algorithms.

```geng
type Extractable
    = CanBeExtracted
    | CannotBeExtracted
```

Denotes if a key can be exported using the `exportKey` or `exportKeyPair`
functions. If a key is not marked as exportable when it is created or imported, 
any attempts to export the key will fail.

Public keys will always be exportable when generated or imported, regardless of
the `Extractable` value provided when generating the key.

- implicit instances: Eq Extractable, Ord Extractable, Inspect Extractable

### Generate RSA Keys

Generate keys to use with RSA (Rivest-Shamir-Adleman) algorithm.

```geng
type RsaOaepKey
```

A key generated and for use with the RSA-OAEP algorithm used to encrypt and 
decrypt values.

```geng
type RsaPssKey
```

A key generated for use with the RSA-PSS algorithm. Used to sign and verify 
values.

```geng
type RsaSsaPkcs1V1_5Key
```

A key generated for use with the RSASSA-PKCS1-v1_5 algorithm. Used to sign 
and verify values.

```geng
type alias RsaKeyParams =
    { modulusLength : Int, hash : DigestAlgorithm, extractable : Extractable }
```

Parameters required to generate a key for use with the RSA algorithm.

- `modulusLength` is clamped be at least 2048 and no greater than 4096. If the
`Int` used is outside of that range, it will be corrected. It also needs to be
divisible by 8.
- `hash` is the `DigestAlgorithm` that's used for key generation
- `extractable` denotes that if this key is extractable or not. For more information,
see the [`Extractable` type documentation](#Extractable).

A missing part of these parameters is the public exponent. Generated keys will always
have a `[ 1, 0, 1 ]` or `65537` public exponent. This is a recommended value and a value 
that works across the `browser` and `node` platforms. If you have need for other public
exponents, please file a ticket!

```geng
type RsaKeyGenerationError
    = ModulusLengthNotDivisibleByEight
```

Errors that can happen when generating a key for use with the RSA algorithm. There is
a single case where this function can fail at runtime:

- When the passed `modulusLength` is not divisible by 8, as is required by the algorithm.
This is captured by `ModulusLengthNotDivisibleByEight`.

- implicit instances: Eq RsaKeyGenerationError, Ord RsaKeyGenerationError, Inspect RsaKeyGenerationError

```geng
generateRsaOaepKeyPair : SecureContext -> RsaKeyParams -> Task RsaKeyGenerationError (KeyPair RsaOaepKey RsaKeyParams)
```

Generate a new key pair using the RSA-OAEP algorithm.

Produces a `KeyPair` that can be used to encrypt data with [`encryptWithRsaOaep`](#encryptWithRsaOaep) 
and decrypt data with [`decryptWithRsaOaep`](#decryptWithRsaOaep).

```geng
generateRsaPssKeyPair : SecureContext -> RsaKeyParams -> Task RsaKeyGenerationError (KeyPair RsaPssKey RsaKeyParams)
```

Generate a new key using the RSA-PSS algorithm.

Produces a `KeyPair` that can be used to sign data with [`signWithRsaPss`](#signWithRsaPss) 
and verify data with [`verifyWithRsaPss`](#verifyWithRsaPss).

```geng
generateRsaSsaPkcs1V1_5KeyPair : SecureContext -> RsaKeyParams -> Task RsaKeyGenerationError (KeyPair RsaSsaPkcs1V1_5Key RsaKeyParams)
```

Generate a new key using the RSASSA-PKCS1-v1_5 algorithm.

Produces a `KeyPair` that can be used to sign data with 
[`signWithRsaSsaPkcs1V1_5`](#signWithRsaSsaPkcs1V1_5) and verify data with 
[`verifyWithRsaSsaPkcs1V1_5`](#verifyWithRsaSsaPkcs1V1_5).

### Generate AES Keys

Generate keys to use with AES (Advanced Encryption Standard) algorithm.

```geng
type AesCtrKey
```

Represents a key generated and for use with the AES-CTR algorithm used to
encrypt and decrypt values.

```geng
type AesCbcKey
```

Represents a key generated and for use with the AES-CBC algorithm used to
encrypt and decrypt values.

```geng
type AesGcmKey
```

Represents a key generated and for use with the AES-GCM algorithm used to
encrypt and decrypt values.

```geng
type alias AesKeyParams =
    { length : AesLength, extractable : Extractable }
```

Parameters required to generates an AES key.

- `length` is the length, in bits, of the generated key. It must be one of the
[`AesLength`](#AesLength) type.
- `extractable` denotes that if this key is extractable or not. For more information,
see the [`Extractable` type documentation](#Extractable).

```geng
type AesLength
    = AesLength128
    | AesLength192
    | AesLength256
```

The length of bits of the key that is being generated using the AES 
algorithm. These are the only values that can be chosen.

The Web Crypto API supports a length of 192, but some browsers do not implement
this. To keep compatability across the `browser` platform, the option is not provided.

- implicit instances: Eq AesLength, Ord AesLength, Inspect AesLength

```geng
generateAesCtrKey : SecureContext -> AesKeyParams -> Task x (Key AesCtrKey AesKeyParams)
```

Generate a new key using the AES-CTR algorithm.

Produces a `Key` that can be used to encrypt data with [`encryptWithAesCtr`](#encryptWithAesCtr) 
and decrypt data with [`decryptWithAesCtr`](#decryptWithAesCtr).

```geng
generateAesCbcKey : SecureContext -> AesKeyParams -> Task x (Key AesCbcKey AesKeyParams)
```

Generate a new key using the AES-CBC algorithm.

Produces a `Key` that can be used to encrypt data with [`encryptWithAesCbc`](#encryptWithAesCbc) 
and decrypt data with [`decryptWithAesCbc`](#decryptWithAesCbc).

```geng
generateAesGcmKey : SecureContext -> AesKeyParams -> Task x (Key AesGcmKey AesKeyParams)
```

Generate a new key using the AES-GCM algorithm.

Produces a `Key` that can be used to encrypt data with [`encryptWithAesGcm`](#encryptWithAesGcm) 
and decrypt data with [`decryptWithAesGcm`](#decryptWithAesGcm).

### Generate EC Keys

Generate keys to use with EC (Elliptic Curve) algorithm.

```geng
type EcdsaKey
```

Represents a key generated and for use with the ECDSA algorithm used to
sign and verify values.

```geng
type alias EcKeyParams =
    { namedCurve : EcNamedCurve, extractable : Extractable }
```

Parameters required to generates an AES key.

- `namedCurve` is the curve used to generate the key. It must be one of the
[`EcNamedCurve`](#EcNamedCurve) variant.
- `extractable` denotes that if this key is extractable or not. For more information,
see the [`Extractable` type documentation](#Extractable).

```geng
type EcNamedCurve
    = P256
    | P384
    | P521
```

The name of the elliptic curve to use for the generated key.

- implicit instances: Eq EcNamedCurve, Ord EcNamedCurve, Inspect EcNamedCurve

```geng
generateEcdsaKeyPair : SecureContext -> EcKeyParams -> Task x (KeyPair EcdsaKey EcKeyParams)
```

Generate a new key using the ECDSA algorithm.

Produces a `KeyPair` that can be used to sign data with [`signWithEcdsa`](#signWithEcdsa)
and verify data with [`verifyWithEcdsa`](#verifyWithEcdsa).

### Generate Ed25519 Keys

Generate keys to use with the Ed25519 algorithm.

```geng
type Ed25519Key
```

A key generated for use with the Ed25519 algorithm. Used to sign and verify
values.

```geng
type Ed25519KeyGenerationError
    = Ed25519KeyGenerationNotSupported
```

Errors that can happen when generating a key for use with the Ed25519
algorithm.

- `Ed25519KeyGenerationNotSupported` happens when the runtime's Web Crypto API
does not implement Ed25519.

- implicit instances: Eq Ed25519KeyGenerationError, Ord Ed25519KeyGenerationError, Inspect Ed25519KeyGenerationError

```geng
generateEd25519KeyPair : SecureContext -> Extractable -> Task Ed25519KeyGenerationError (KeyPair Ed25519Key {})
```

Generate a new key using the Ed25519 algorithm.

Produces a `KeyPair` that can be used to sign data with [`signWithEd25519`](#signWithEd25519)
and verify data with [`verifyWithEd25519`](#verifyWithEd25519).

### Generate HMAC Keys

Generate keys to use with HMAC (Hash-Based Message Authentication Code) algorithm.

```geng
type HmacKey
```

A key generated and for use with the HMAC algorithm used to sign and verify 
values.

```geng
type alias HmacKeyParams =
    { length : Maybe Int, hash : DigestAlgorithm, extractable : Extractable }
```

Parameters required to generate a key for use with the HMAC algorithm.

- `length` is the length of the resulting key in bits. If `Nothing`, the key 
will be equal in bits to the passed `DigestAlgorithm`. It's recommended to pass 
`Nothing` and let the length of the key be equal to the hash function (`DigestAlgorithm`).
If passed, the `length` is clamped be at least 8 and no greater than 2048. 
If the `Int` used is outside of that range, it will be corrected.
- `hash` is the `DigestAlgorithm` that's used for key generation
- `extractable` denotes that if this key is extractable or not. For more information,
see the [`Extractable` type documentation](#Extractable).

```geng
type HmacKeyGenerationError
    = HmacLengthNotDivisibleByEight
```

Errors that can happen when generating a key for use with the RSA algorithm.

Errors that can happen when enerating a key for use with the HMAC algorithm. 
There's a single case where this function can fail:

- When the passed `length` is not divisible by 8, as is required by the 
algorithm. This is captured by `HmacLengthNotDivisibleByEight`.

- implicit instances: Eq HmacKeyGenerationError, Ord HmacKeyGenerationError, Inspect HmacKeyGenerationError

```geng
generateHmacKey : SecureContext -> HmacKeyParams -> Task HmacKeyGenerationError (Key HmacKey HmacKeyParams)
```

Generate a new key using the HMAC algorithm.

Produces a `Key` that can be used to sign data with [`signWithHmac`](#signWithHmac) 
and verify data with [`verifyWithHmac`](#verifyWithHmac).

## Export Keys

Export keys in various formats. Available formats depend on the key being exported. For more 
information on exporting keys, check out the [MDN web docs](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/exportKey)
for the Web Crypto API.

```geng
type ExportKeyError
    = KeyNotExportable
```

Errors that can arise when exporting keys.

- `KeyNotExportable` happens when trying to export a key that was not made
`Extractable` during creation or import. This only applies to private keys,
as public keys are always exportable.

- implicit instances: Eq ExportKeyError, Ord ExportKeyError, Inspect ExportKeyError

### Export RSA Keys

```geng
exportRsaOaepPublicKeyAsSpki : PublicKey RsaOaepKey RsaKeyParams -> Task {} Bytes
```

(no comment)

```geng
exportRsaOaepPublicKeyAsJwk : PublicKey RsaOaepKey RsaKeyParams -> Task {} Value
```

(no comment)

```geng
exportRsaOaepPrivateKeyAsPkcs8 : PrivateKey RsaOaepKey RsaKeyParams -> Task ExportKeyError Bytes
```

(no comment)

```geng
exportRsaOaepPrivateKeyAsJwk : PrivateKey RsaOaepKey RsaKeyParams -> Task ExportKeyError Value
```

(no comment)

```geng
exportRsaPssPublicKeyAsSpki : PublicKey RsaPssKey RsaKeyParams -> Task {} Bytes
```

(no comment)

```geng
exportRsaPssPublicKeyAsJwk : PublicKey RsaPssKey RsaKeyParams -> Task {} Value
```

(no comment)

```geng
exportRsaPssPrivateKeyAsPkcs8 : PrivateKey RsaPssKey RsaKeyParams -> Task ExportKeyError Bytes
```

(no comment)

```geng
exportRsaPssPrivateKeyAsJwk : PrivateKey RsaPssKey RsaKeyParams -> Task ExportKeyError Value
```

(no comment)

```geng
exportRsaSsaPkcs1V1_5PublicKeyAsSpki : PublicKey RsaSsaPkcs1V1_5Key RsaKeyParams -> Task {} Bytes
```

(no comment)

```geng
exportRsaSsaPkcs1V1_5PublicKeyAsJwk : PublicKey RsaSsaPkcs1V1_5Key RsaKeyParams -> Task {} Value
```

(no comment)

```geng
exportRsaSsaPkcs1V1_5PrivateKeyAsPkcs8 : PrivateKey RsaSsaPkcs1V1_5Key RsaKeyParams -> Task ExportKeyError Bytes
```

(no comment)

```geng
exportRsaSsaPkcs1V1_5PrivateKeyAsJwk : PrivateKey RsaSsaPkcs1V1_5Key RsaKeyParams -> Task ExportKeyError Value
```

(no comment)

### Export AES Keys

```geng
exportAesCtrKeyAsRaw : Key AesCtrKey AesKeyParams -> Task ExportKeyError Bytes
```

(no comment)

```geng
exportAesCtrKeyAsJwk : Key AesCtrKey AesKeyParams -> Task ExportKeyError Value
```

(no comment)

```geng
exportAesCbcKeyAsRaw : Key AesCbcKey AesKeyParams -> Task ExportKeyError Bytes
```

(no comment)

```geng
exportAesCbcKeyAsJwk : Key AesCbcKey AesKeyParams -> Task ExportKeyError Value
```

(no comment)

```geng
exportAesGcmKeyAsRaw : Key AesGcmKey AesKeyParams -> Task ExportKeyError Bytes
```

(no comment)

```geng
exportAesGcmKeyAsJwk : Key AesGcmKey AesKeyParams -> Task ExportKeyError Value
```

(no comment)

### Export EC Keys

```geng
exportEcdsaPublicKeyAsRaw : PublicKey EcdsaKey EcKeyParams -> Task {} Bytes
```

(no comment)

```geng
exportEcdsaPublicKeyAsSpki : PublicKey EcdsaKey EcKeyParams -> Task {} Bytes
```

(no comment)

```geng
exportEcdsaPublicKeyAsJwk : PublicKey EcdsaKey EcKeyParams -> Task {} Value
```

(no comment)

```geng
exportEcdsaPrivateKeyAsPkcs8 : PrivateKey EcdsaKey EcKeyParams -> Task ExportKeyError Bytes
```

(no comment)

```geng
exportEcdsaPrivateKeyAsJwk : PrivateKey EcdsaKey EcKeyParams -> Task ExportKeyError Value
```

(no comment)

### Export Ed25519 Keys

```geng
exportEd25519PublicKeyAsRaw : PublicKey Ed25519Key {} -> Task {} Bytes
```

(no comment)

```geng
exportEd25519PublicKeyAsSpki : PublicKey Ed25519Key {} -> Task {} Bytes
```

(no comment)

```geng
exportEd25519PublicKeyAsJwk : PublicKey Ed25519Key {} -> Task {} Value
```

(no comment)

```geng
exportEd25519PrivateKeyAsPkcs8 : PrivateKey Ed25519Key {} -> Task ExportKeyError Bytes
```

(no comment)

```geng
exportEd25519PrivateKeyAsJwk : PrivateKey Ed25519Key {} -> Task ExportKeyError Value
```

(no comment)

### Export HMAC Keys

```geng
exportHmacKeyAsRaw : Key HmacKey HmacKeyParams -> Task ExportKeyError Bytes
```

(no comment)

```geng
exportHmacKeyAsJwk : Key HmacKey HmacKeyParams -> Task ExportKeyError Value
```

(no comment)

## Import Keys

Import keys generated in this module or generated elsewhere. For more information on exporting keys, 
check out the [MDN web docs](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/importKey)
for the Web Crypto API.

### Import RSA Keys

```geng
type alias ImportRsaKeyParams =
    { hash : DigestAlgorithm }
```

Parameters required for importing a key using an RSA algorithm.

```geng
type ImportRsaKeyError
    = ImportRsaKeyError
```

Errors that can happen when importing a key using an RSA algorithm. There are a few possible 
reasons this error happens:

- The passed key value (either `Json.Encode.Value` or `Bytes`) is not a valid key and cannot be 
imported.
- The `hash` passed to the function does not match the `hash` of the imported key. This only 
happens when importing a JSON Web Key. It is recommended to _always_ match the hash of the 
imported key or you will get different results when using the imported key, even when not importing
in the JSON Web Key format.

- implicit instances: Eq ImportRsaKeyError, Ord ImportRsaKeyError, Inspect ImportRsaKeyError

```geng
importRsaOaepPublicKeyFromJwk : SecureContext -> ImportRsaKeyParams -> Value -> Task ImportRsaKeyError (PublicKey RsaOaepKey RsaKeyParams)
```

(no comment)

```geng
importRsaOaepPublicKeyFromSpki : SecureContext -> ImportRsaKeyParams -> Bytes -> Task ImportRsaKeyError (PublicKey RsaOaepKey RsaKeyParams)
```

(no comment)

```geng
importRsaOaepPrivateKeyFromJwk : SecureContext -> Extractable -> ImportRsaKeyParams -> Value -> Task ImportRsaKeyError (PrivateKey RsaOaepKey RsaKeyParams)
```

(no comment)

```geng
importRsaOaepPrivateKeyFromPkcs8 : SecureContext -> Extractable -> ImportRsaKeyParams -> Bytes -> Task ImportRsaKeyError (PrivateKey RsaOaepKey RsaKeyParams)
```

(no comment)

```geng
importRsaPssPublicKeyFromJwk : SecureContext -> ImportRsaKeyParams -> Value -> Task ImportRsaKeyError (PublicKey RsaPssKey RsaKeyParams)
```

(no comment)

```geng
importRsaPssPublicKeyFromSpki : SecureContext -> ImportRsaKeyParams -> Bytes -> Task ImportRsaKeyError (PublicKey RsaPssKey RsaKeyParams)
```

(no comment)

```geng
importRsaPssPrivateKeyFromJwk : SecureContext -> Extractable -> ImportRsaKeyParams -> Value -> Task ImportRsaKeyError (PrivateKey RsaPssKey RsaKeyParams)
```

(no comment)

```geng
importRsaPssPrivateKeyFromPkcs8 : SecureContext -> Extractable -> ImportRsaKeyParams -> Bytes -> Task ImportRsaKeyError (PrivateKey RsaPssKey RsaKeyParams)
```

(no comment)

```geng
importRsaSsaPkcs1V1_5PrivateKeyFromJwk : SecureContext -> Extractable -> ImportRsaKeyParams -> Value -> Task ImportRsaKeyError (PrivateKey RsaSsaPkcs1V1_5Key RsaKeyParams)
```

(no comment)

```geng
importRsaSsaPkcs1V1_5PrivateKeyFromPkcs8 : SecureContext -> Extractable -> ImportRsaKeyParams -> Bytes -> Task ImportRsaKeyError (PrivateKey RsaSsaPkcs1V1_5Key RsaKeyParams)
```

(no comment)

```geng
importRsaSsaPkcs1V1_5PublicKeyFromJwk : SecureContext -> ImportRsaKeyParams -> Value -> Task ImportRsaKeyError (PublicKey RsaSsaPkcs1V1_5Key RsaKeyParams)
```

(no comment)

```geng
importRsaSsaPkcs1V1_5PublicKeyFromSpki : SecureContext -> ImportRsaKeyParams -> Bytes -> Task ImportRsaKeyError (PublicKey RsaSsaPkcs1V1_5Key RsaKeyParams)
```

(no comment)

### Import AES Keys

```geng
type ImportAesKeyError
    = ImportAesKeyError
```

Errors that can happen when importing a key using an AES algorithm. There's only one known
instance where this error can appear:

- The passed key value (either `Json.Encode.Value` or `Bytes`) is not a valid key and cannot be 
imported.

- implicit instances: Eq ImportAesKeyError, Ord ImportAesKeyError, Inspect ImportAesKeyError

```geng
importAesCbcKeyFromJwk : SecureContext -> Extractable -> Value -> Task ImportAesKeyError (Key AesCbcKey AesKeyParams)
```

(no comment)

```geng
importAesCbcKeyFromRaw : SecureContext -> Extractable -> Bytes -> Task ImportAesKeyError (Key AesCbcKey AesKeyParams)
```

(no comment)

```geng
importAesCtrKeyFromJwk : SecureContext -> Extractable -> Value -> Task ImportAesKeyError (Key AesCtrKey AesKeyParams)
```

(no comment)

```geng
importAesCtrKeyFromRaw : SecureContext -> Extractable -> Bytes -> Task ImportAesKeyError (Key AesCtrKey AesKeyParams)
```

(no comment)

```geng
importAesGcmKeyFromJwk : SecureContext -> Extractable -> Value -> Task ImportAesKeyError (Key AesGcmKey AesKeyParams)
```

(no comment)

```geng
importAesGcmKeyFromRaw : SecureContext -> Extractable -> Bytes -> Task ImportAesKeyError (Key AesGcmKey AesKeyParams)
```

(no comment)

### Import EC Keys

```geng
type ImportEcKeyError
    = ImportEcKeyError
```

Errors that can happen when importing a key using an EC algorithm. There are two 
possible reasons this error happens:

- The passed key value (either `Json.Encode.Value` or `Bytes`) is not a valid key 
and cannot be imported.
- The `EcNamedCurve` passed to the function does not match the `EcNamedCurve` of 
the imported key.

- implicit instances: Eq ImportEcKeyError, Ord ImportEcKeyError, Inspect ImportEcKeyError

```geng
importEcdsaPrivateKeyFromJwk : SecureContext -> Extractable -> EcNamedCurve -> Value -> Task ImportEcKeyError (PrivateKey EcdsaKey EcKeyParams)
```

(no comment)

```geng
importEcdsaPrivateKeyFromPkcs8 : SecureContext -> Extractable -> EcNamedCurve -> Bytes -> Task ImportEcKeyError (PrivateKey EcdsaKey EcKeyParams)
```

(no comment)

```geng
importEcdsaPrivateKeyFromSpki : SecureContext -> Extractable -> EcNamedCurve -> Bytes -> Task ImportEcKeyError (PrivateKey EcdsaKey EcKeyParams)
```

(no comment)

```geng
importEcdsaPublicKeyFromJwk : SecureContext -> EcNamedCurve -> Value -> Task ImportEcKeyError (PublicKey EcdsaKey EcKeyParams)
```

(no comment)

```geng
importEcdsaPublicKeyFromRaw : SecureContext -> EcNamedCurve -> Bytes -> Task ImportEcKeyError (PublicKey EcdsaKey EcKeyParams)
```

(no comment)

```geng
importEcdsaPublicKeyFromSpki : SecureContext -> EcNamedCurve -> Bytes -> Task ImportEcKeyError (PublicKey EcdsaKey EcKeyParams)
```

(no comment)

### Import Ed25519 Keys

```geng
type ImportEd25519KeyError
    = ImportEd25519KeyError
    | ImportEd25519KeyNotSupported
```

Errors that can happen when importing a key using the Ed25519 algorithm.
There are two reasons this error can happen:

- `ImportEd25519KeyError`: the passed key value (either `Json.Encode.Value` or
`Bytes`) is not a valid key and cannot be imported.
- `ImportEd25519KeyNotSupported`: the runtime's Web Crypto API does not
implement Ed25519.

- implicit instances: Eq ImportEd25519KeyError, Ord ImportEd25519KeyError, Inspect ImportEd25519KeyError

```geng
importEd25519PublicKeyFromRaw : SecureContext -> Bytes -> Task ImportEd25519KeyError (PublicKey Ed25519Key {})
```

(no comment)

```geng
importEd25519PublicKeyFromSpki : SecureContext -> Bytes -> Task ImportEd25519KeyError (PublicKey Ed25519Key {})
```

(no comment)

```geng
importEd25519PublicKeyFromJwk : SecureContext -> Value -> Task ImportEd25519KeyError (PublicKey Ed25519Key {})
```

(no comment)

```geng
importEd25519PrivateKeyFromPkcs8 : SecureContext -> Extractable -> Bytes -> Task ImportEd25519KeyError (PrivateKey Ed25519Key {})
```

(no comment)

```geng
importEd25519PrivateKeyFromJwk : SecureContext -> Extractable -> Value -> Task ImportEd25519KeyError (PrivateKey Ed25519Key {})
```

(no comment)

### Import HMAC Keys

```geng
type ImportHmacKeyError
    = ImportHmacKeyError
```

Errors that can happen when importing a key using an HMAC algorithm. There are three 
known reasons an errors can happen when importing HMAC keys:

- The passed key `Bytes` value (either `Json.Encode.Value` or `Bytes`) is not a valid key 
and cannot be imported.
- The `length` passed to the function is not correct for the imported key.
- The `hash` passed to the function does not match the `hash` of the imported key.
This only happens when importing a JSON Web Key. It is recommended to _always_ match 
the hash of the imported key or you will get different results when using the imported 
key for cryptographic functions.

- implicit instances: Eq ImportHmacKeyError, Ord ImportHmacKeyError, Inspect ImportHmacKeyError

```geng
importHmacKeyFromJwk : SecureContext -> Extractable -> DigestAlgorithm -> Maybe Int -> Value -> Task ImportHmacKeyError (Key HmacKey HmacKeyParams)
```

(no comment)

```geng
importHmacKeyFromRaw : SecureContext -> Extractable -> DigestAlgorithm -> Maybe Int -> Bytes -> Task ImportHmacKeyError (Key HmacKey HmacKeyParams)
```

(no comment)

## Password Hashing (PBKDF2)

Derive bits from a password using the PBKDF2 (Password-Based Key Derivation Function 2)
algorithm. This is the recommended way to hash passwords for storage.

To hash a password:

1. Convert the password to `Bytes` (for example, with `Bytes.fromString`) and import
   it using [`importPbkdf2KeyFromRaw`](#importPbkdf2KeyFromRaw).
2. Generate a random salt (at least 16 bytes) using
   [`getRandomUInt8Values`](#getRandomUInt8Values). Store this salt alongside the
   resulting hash so the same hash can be reproduced later.
3. Call [`deriveBitsWithPbkdf2`](#deriveBitsWithPbkdf2) with the imported key,
   the salt, an iteration count (at least 600,000 for SHA-256 and SHA-384, or
   210,000 for SHA-512 — higher is better), a hash algorithm, and an optional
   length of the hash in bits. Pass `Nothing` for the length to default to the
   hash's native output size (256 bits for SHA-256, 384 for SHA-384, 512 for
   SHA-512), which is the recommended choice for password hashing.

To check a password against a stored hash, derive it again with the stored salt
and iteration count, and compare the two with
[`constantTimeEqual`](#constantTimeEqual), never with `==`, which can stop at
the first byte that differs and so tells an attacker timing it how much of a
guess was right.

```geng
type Pbkdf2Key
```

A key, imported from password material, for use with the PBKDF2 algorithm.

```geng
type alias Pbkdf2Params =
    { salt : Bytes, iterations : Int, hash : DigestAlgorithm }
```

Parameters required to derive bits using the PBKDF2 algorithm.

- `salt` must be at least 16 bytes. The same salt must be reused to reproduce
the same hash for a given password. Generate one with
[`getRandomUInt8Values`](#getRandomUInt8Values).
- `iterations` is the number of times the underlying hash function is applied.
Higher values are more resistant to brute force attacks. A minimum is enforced
based on the `hash` algorithm, per OWASP recommendations: 600,000 for SHA-256
and SHA-384, and 210,000 for SHA-512. These are minimums — higher values are
better.
- `hash` is the `DigestAlgorithm` used internally by PBKDF2.

```geng
type ImportPbkdf2KeyError
    = ImportPbkdf2KeyError
```

Errors that can happen when importing a key for use with the PBKDF2
algorithm.

- `ImportPbkdf2KeyError` happens when the passed `Bytes` cannot be imported as
a PBKDF2 key.

- implicit instances: Eq ImportPbkdf2KeyError, Ord ImportPbkdf2KeyError, Inspect ImportPbkdf2KeyError

```geng
importPbkdf2KeyFromRaw : SecureContext -> Bytes -> Task ImportPbkdf2KeyError (Key Pbkdf2Key {})
```

Import some `Bytes` as a PBKDF2 key. Typically these `Bytes` are produced
by encoding a password (for example, with `Bytes.fromString`).

The resulting key can be used with [`deriveBitsWithPbkdf2`](#deriveBitsWithPbkdf2)
to produce a hash of the password.

```geng
type Pbkdf2DeriveBitsError
    = Pbkdf2DeriveBitsErrorSaltTooShort
    | Pbkdf2DeriveBitsErrorIterationsInvalid
    | Pbkdf2DeriveBitsErrorInvalidLength
    | Pbkdf2DeriveBitsError
```

Errors that can happen when deriving bits with the PBKDF2 algorithm.

- `Pbkdf2DeriveBitsErrorSaltTooShort` happens when the `salt` in `Pbkdf2Params`
is less than 16 bytes.
- `Pbkdf2DeriveBitsErrorIterationsInvalid` happens when `iterations` is lower
than the OWASP-recommended minimum for the chosen `hash` (600,000 for SHA-256
and SHA-384, 210,000 for SHA-512), including zero or negative values.
- `Pbkdf2DeriveBitsErrorInvalidLength` happens when the requested length, in
bits, is not a non-zero multiple of 8.
- `Pbkdf2DeriveBitsError` captures any other unexpected errors.

- implicit instances: Eq Pbkdf2DeriveBitsError, Ord Pbkdf2DeriveBitsError, Inspect Pbkdf2DeriveBitsError

```geng
deriveBitsWithPbkdf2 : Pbkdf2Params -> Maybe Int -> Key Pbkdf2Key {} -> Task Pbkdf2DeriveBitsError Bytes
```

Derive some `Bytes` from a PBKDF2 key. 

The `Maybe Int` is the number of bits to derive: if `Just`, the value must be 
a non-zero multiple of 8; if `Nothing`, defaults to the native output size of 
the chosen `hash` (256 bits for SHA-256, 384 for SHA-384, 512 for SHA-512), 
which is the recommended size for password hashing.

Be sure to store the resulting `Bytes` together with the `salt` and `iterations` 
from the [`Pbkdf2Params`](#Pbkdf2Params) so the hash can be reproduced when 
verifying a password later.

```geng
constantTimeEqual : Bytes -> Bytes -> Bool
```

Whether two `Bytes` are the same, in a time that depends on their length and
not on where they differ: every byte of both is read whatever the first ones
held. For comparing secrets, a password's derived hash or a MAC computed again,
where `==` would answer sooner the sooner the bytes differ and so let an
attacker who can time it learn a secret a byte at a time (a security review's
L9). Bytes of different lengths are `False` at once: the length of a hash is
not a secret.
