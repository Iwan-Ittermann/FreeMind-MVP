# src/components/landing

- Public subpages render inside `SiteShell` with `.site-theme`; keep `LandingClassic` on plain `.landing-theme`, so the `/2` backup stays visually untouched.
- Start-page logic (join target, archive, vote display) lives in `src/lib/landing/featured.ts` with tests; sections here only render it.
