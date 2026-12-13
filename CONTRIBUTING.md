# Contributing to VetStore Pro

Use the [setup instructions](README.md) and create a focused branch from main. Describe the store workflow affected and how to reproduce any bug. Use fictional records only. Keep credentials, local databases, real invoices and customer details out of Git, issues and screenshots.

Keep transaction rules in store.ts and add regression tests in store.test.ts. Preserve integer paisa arithmetic and atomic stock updates. Document any storage migration and test it against a copy of synthetic data.

Before opening a pull request, run `npm test` and `npm run build`. Run the Chromium smoke check from the README for changes to checkout, printing, caching or storage. Check narrow and desktop layouts. Include test results, remaining limitations and relevant screenshots in your pull request. Contributions use the project's MIT license.
