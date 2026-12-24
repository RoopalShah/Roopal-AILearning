import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative paths, so the build also works from a subfolder such as GitHub Pages.
  base: './',
  test: {
    // A fixed zone far from UTC, so that time zone mistakes show up in tests.
    env: { TZ: 'America/New_York' },
  },
})
