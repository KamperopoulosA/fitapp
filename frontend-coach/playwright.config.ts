import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: { baseURL: 'http://127.0.0.1:15175', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: [
    {
      command: 'mvnw.cmd "-Dspring-boot.run.useTestClasspath=true" "-Dspring-boot.run.profiles=test" "-Dspring-boot.run.arguments=--spring.config.additional-location=file:./src/test/resources/ --server.port=18082 --density.auth.disabled=false --density.cors.allowed-origins=http://127.0.0.1:15175" spring-boot:run',
      cwd: '../backend-coach', url: 'http://127.0.0.1:18082/actuator/health', timeout: 180_000, reuseExistingServer: false,
    },
    {
      command: 'npm run build -- --outDir .offline-e2e-dist && npm run preview -- --outDir .offline-e2e-dist --host 127.0.0.1 --port 15175 --strictPort',
      env: { VITE_API_BASE_URL: 'http://127.0.0.1:18082', VITE_DEV_TRUSTED_ADMIN: 'false' },
      url: 'http://127.0.0.1:15175', timeout: 90_000, reuseExistingServer: false,
    },
  ],
});
