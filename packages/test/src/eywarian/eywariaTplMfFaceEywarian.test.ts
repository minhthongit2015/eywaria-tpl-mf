import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APP_INFO, FACE_INFO } from '@eywaria-tpl-mf/core';
import { eywariaTplMfFaceEywarianDef } from '@eywaria-tpl-mf/eywarian/face';

interface DeclaredEywarian {
  readonly eywarianId: string;
  readonly kind: string;
  readonly users?: string;
  readonly origins?: readonly string[];
}

/** The manifest at the project root, read where it is: a generated project keeps this layout. */
const manifest = JSON.parse(
  readFileSync(new URL('../../../../eywaria.registration.json', import.meta.url), 'utf8'),
) as { readonly eywarians: readonly DeclaredEywarian[] };

describe('the faces’ eywarian', () => {
  it('is its own eywarian, never the daemon’s', () => {
    expect(eywariaTplMfFaceEywarianDef.id).toBe(`eywarian:${FACE_INFO.id}`);
    expect(FACE_INFO.id).not.toBe(APP_INFO.id);
  });

  it('publishes no operations: the product’s api is the daemon’s', () => {
    expect(eywariaTplMfFaceEywarianDef.api).toBeUndefined();
  });

  it('is the one app entry of the registration, beside the daemon’s standalone one', () => {
    const byId = new Map(manifest.eywarians.map((entry) => [entry.eywarianId, entry]));
    expect(byId.get(APP_INFO.id)?.kind).toBe('standalone');
    const face = byId.get(FACE_INFO.id);
    expect(face?.kind).toBe('app');
    expect(face?.users).toBe('owner-reach');
  });

  it('lists the origins the faces are served from, so a mailed link can return to them', () => {
    const origins = manifest.eywarians.find((entry) => entry.eywarianId === FACE_INFO.id)?.origins;
    expect(origins).toContain('http://localhost:4460');
    expect(origins).toContain('http://127.0.0.1:4460');
    // The window's own origin is listed for the connection; it never receives a mailed link.
    expect(origins).toContain('tauri://localhost');
  });
});
