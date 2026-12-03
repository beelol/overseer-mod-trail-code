# Overseer mod for Trail Code (unofficial)

[Trail Code](https://github.com/trailhq/Trail-Code) is a separate project by its own authors. This mod connects it to [Overseer](https://beelol.github.io/overseer-site/), a Mac app for running coding agents. The mod is not made, endorsed by or affiliated with that project.

This mod is a recipe: before a turn it adds a short, source-attributed code map that upstream [Trail Code](https://github.com/trailhq/Trail-Code) makes from a private snapshot of the workspace. `mod.toml` pins Trail Code's published package (`@nanonets/graft`) by version and integrity, and Overseer builds it from npm with its own pinned pnpm. This repository holds only the recipe, the adapter script, and the lock and audit of the package's dependencies.

To install it, open the Mods menu in Overseer, choose **Install from GitHub…** and enter `github.com/beelol/overseer-mod-trail-code@v2.0.3`.

## License

Licensed under either of:

* MIT License ([LICENSE-MIT](LICENSE-MIT) or <http://opensource.org/licenses/MIT>)
* Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE) or <http://www.apache.org/licenses/LICENSE-2.0>)

at your option. Copyright (c) 2026 STATION 42 INTERACTIVE LLC.

This repository holds no upstream files except [LICENSE-TRAIL-CODE](LICENSE-TRAIL-CODE), a copy of Trail Code's own MIT licence (Copyright (c) 2026 Context Graph Engine contributors). Overseer installs Trail Code (`@nanonets/graft`), the packages in `pnpm-lock.yaml` and Node.js from where they are published, and each stays under its own licence and holder.

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in the work by you, as defined in the Apache-2.0 license, shall be dual licensed as above, without any additional terms or conditions. Each commit carries a DCO `Signed-off-by:` line; see [CONTRIBUTING.md](CONTRIBUTING.md).
