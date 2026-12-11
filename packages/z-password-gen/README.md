# [prose: the heading]

`z-password-gen`

## What it is

[prose: what the package is for]

## Using it

```ts
import PasswordGen from "z-password-gen";

const generator = new PasswordGen();

// Chainable: 32 characters from lowercase, uppercase, numbers, special characters and whitespace.
generator.setLength(32).generateKeyspace("lunsw");

// A new password each time it is read: keep it to use it again.
const password = generator.password;
```

## Docs

[prose: the docs live in the package explorer, with the full reference: `docs/` in this folder]
