import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findUnsafeFiles } from './check-artifact.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('build and Karma exclude JSON assets; Hosting independently excludes them', () => {
  const architects = JSON.parse(read('angular.json')).projects.skeleton.architect;
  for (const target of ['build', 'test']) {
    const assets = architects[target].options.assets;
    assert.equal(assets.includes('src/assets'), false);
    assert.ok(assets.some(asset => asset.input === 'src/assets' && asset.ignore.includes('**/*.json')));
  }
  assert.ok(JSON.parse(read('firebase.json')).hosting.ignore.includes('**/assets/**/*.json'));
});

test('local Firebase uses demo project and loopback endpoints', () => {
  const local = read('src/environments/environment.ts');

  assert.match(local, /production:\s*false/);
  assert.match(local, /useEmulators:\s*true/);
  assert.match(local, /projectId:\s*'demo-leds-local'/);

  assert.ok(local.includes(
    "apiUrl: 'http://127.0.0.1:5001/demo-leds-local/us-central1/app/'"
  ));

  assert.ok(local.includes(
    "apiBaseUrl: 'http://127.0.0.1:5001/demo-leds-local/us-central1/api/api'"
  ));

  assert.match(local, /host:\s*'127\.0\.0\.1'/);
  assert.match(local, /authPort:\s*9099/);
  assert.match(local, /firestorePort:\s*8080/);
  assert.match(local, /functionsPort:\s*5001/);

  assert.doesNotMatch(local, /cloudfunctions\.net/);
  assert.doesNotMatch(local, /admin-los-encargos-de-salomon/);
  assert.doesNotMatch(local, /databaseURL|databasePort/);
});

test('production uses the new Firebase project without emulators', () => {
  const prod = read('src/environments/environment.prod.ts');

  assert.match(prod, /production:\s*true/);
  assert.match(prod, /useEmulators:\s*false/);
  assert.match(prod, /emulators:\s*null/);

  assert.match(
    prod,
    /projectId:\s*['"]admin-los-encargos-de-salomon['"]/
  );

  assert.ok(prod.includes(
    "apiBaseUrl: 'https://us-central1-admin-los-encargos-de-salomon.cloudfunctions.net/api/api'"
  ));

  assert.ok(prod.includes(
    "apiUrl: 'https://legacy-api-disabled.invalid/'"
  ));

  assert.doesNotMatch(prod, /127\.0\.0\.1|localhost|demo-leds-local/);
  assert.doesNotMatch(prod, /databaseURL|databasePort/);
});

test('Firebase modular providers connect Auth and Firestore emulators', () => {
  const providers = read(
    'src/app/core/firebase/firebase.providers.ts'
  );

  assert.match(providers, /provideFirebaseApp\(/);
  assert.match(providers, /initializeApp\(environment\.firebaseConfig\)/);
  assert.match(providers, /provideAuth\(/);
  assert.match(providers, /provideFirestore\(/);

  assert.match(
    providers,
    /connectAuthEmulator\(\s*auth,\s*`http:\/\/\$\{emulators\.host\}:\$\{emulators\.authPort\}`/
  );

  assert.match(
    providers,
    /connectFirestoreEmulator\(\s*firestore,\s*emulators\.host,\s*emulators\.firestorePort/
  );

  assert.match(providers, /if\s*\(!environment\.useEmulators\)/);
  assert.match(providers, /emulators\.host\s*!==\s*'127\.0\.0\.1'/);
  assert.match(providers, /emulators\.authPort\s*!==\s*9099/);
  assert.match(providers, /emulators\.firestorePort\s*!==\s*8080/);
  assert.match(providers, /emulators\.functionsPort\s*!==\s*5001/);

  assert.match(
    providers,
    /environment\.firebaseConfig\.projectId\s*!==\s*'demo-leds-local'/
  );

  assert.match(
    providers,
    /environment\.firebaseConfig\.projectId\s*!==\s*'admin-los-encargos-de-salomon'/
  );

  assert.match(
    providers,
    /environment\.useEmulators\s*\|\|\s*environment\.emulators\s*!==\s*null/
  );
});

test('AppModule uses centralized Firebase and one HTTP initialization', () => {
  const module = read('src/app/app.module.ts');
  const shared = read('src/app/theme/shared/shared.module.ts');

  assert.match(module, /\.\.\.provideLedsFirebase\(\)/);

  assert.doesNotMatch(
    module + shared,
    /@angular\/fire\/compat|AngularFireDatabaseModule|AngularFireModule|USE_EMULATOR/
  );

  assert.equal(
    (module.match(/\bprovideHttpClient\s*\(/g) || []).length,
    1
  );

  assert.match(module, /withInterceptorsFromDi\(\)/);
  assert.match(module, /useClass:\s*LoadingInterceptor/);
});

test('preview build uses local environment and deployment workflows run security checks', () => {
  const preview = read('.github/workflows/firebase-hosting-pull-request.yml');
  assert.ok(preview.includes('npm run build -- --configuration development'));
  for (const name of ['pull-request', 'merge']) {
    assert.ok(read(`.github/workflows/firebase-hosting-${name}.yml`).includes('npm run test:security'));
  }
  const scripts = JSON.parse(read('package.json')).scripts;
  assert.equal(scripts.postbuild, 'npm run check:artifact');
  assert.equal(scripts['postbuild-prod'], 'npm run check:artifact');
});

test('artifact scanner permits visual assets and rejects nested synthetic backups and keys', t => {
  const root = mkdtempSync(join(tmpdir(), 'leds-security-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'assets', 'nested'), { recursive: true });
  writeFileSync(join(root, 'index.html'), '<p>Fictional fixture</p>');
  writeFileSync(join(root, 'assets', 'logo.svg'), '<svg/>');
  assert.equal(findUnsafeFiles(root).length, 0);
  writeFileSync(join(root, 'assets', 'nested', 'fixture.json'), '{"fictional":true}');
  writeFileSync(join(root, 'fake.key'), 'FICTIONAL TEST CONTENT');
  writeFileSync(join(root, '.env.local'), 'FICTIONAL=true');
  assert.equal(findUnsafeFiles(root).length, 3);
  symlinkSync(join(root, 'index.html'), join(root, 'link.html'));
  assert.equal(findUnsafeFiles(root).length, 4);
});

test('artifact scanner fails closed if build does not exist', () => {
  assert.throws(() => findUnsafeFiles('/nonexistent-leds-security-artifact'));
});
