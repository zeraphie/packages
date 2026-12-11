# z-social-links

[prose: what z-social-links does, in a line or two]

## Install

```sh
bun add z-social-links
```

## Use

```ts
import SocialLinks from "z-social-links";

const links = new SocialLinks(".share", {
  email: "someone@example.com",
  telephone: "01234567890",
});
links.services.email.enabled = true;
links.services.gplus.order = 5;
links.renderLinks();
```

[prose: a pointer to the docs for the options, the services and the class]

## Licence

MIT
