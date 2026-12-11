# [prose: the heading]

`z-password-gen`

## What it is

[prose: what the package is for]

## Using it

```ts
import { PasswordGen } from "z-password-gen";

const generator = new PasswordGen({ length: 24, sets: "luns" });

// A new password each time it is read: keep it to use it again.
const password = generator.password;
```

## Docs

[prose: the docs live in the package explorer, with the full reference: `docs/` in this folder]
