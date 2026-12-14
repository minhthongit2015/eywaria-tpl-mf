import { describe, expect, it } from 'vitest';
import {
  DaemonStateStoreImpl,
  EYWARIA_CONNECTION_STATUS,
  EYWARIA_TPL_MF_ERROR_CODE,
  TOOLCHAIN_STATUS,
} from '@eywaria-tpl-mf/core';
import { ToolchainServiceImpl } from '@eywaria-tpl-mf/runtime';
import { fakeProvisioner } from '../support';

const spec = (id: string) => ({
  id,
  displayName: id,
  command: id,
  versionArgs: ['--version'],
  version: '1',
  install: {
    kind: 'archive' as const,
    artifact: () => ({ url: '', format: 'zip' as const, executable: id }),
  },
});

function service() {
  const store = new DaemonStateStoreImpl(
    {
      appId: 'app',
      version: '1',
      pid: 1,
      startedAt: '',
      controlUrl: '',
      webUrl: '',
    },
    { status: EYWARIA_CONNECTION_STATUS.DISABLED, eywarianId: 'app', since: '' },
  );
  const toolchains = new ToolchainServiceImpl({
    store,
    specs: [spec('node'), spec('agent'), spec('broken')],
    root: '/unused',
    preferSystem: true,
    provisioner: fakeProvisioner(['node']),
  });
  return { store, toolchains };
}

describe('ToolchainServiceImpl', () => {
  it('lists every declared toolchain before looking for any', () => {
    expect(
      service()
        .toolchains.list()
        .map((each) => each.status),
    ).toEqual(['unknown', 'unknown', 'unknown']);
  });

  it('finds what the machine has and marks the rest missing', async () => {
    const { toolchains } = service();
    await toolchains.survey();
    expect(toolchains.list().map((each) => [each.id, each.status])).toEqual([
      ['node', TOOLCHAIN_STATUS.READY],
      ['agent', TOOLCHAIN_STATUS.MISSING],
      ['broken', TOOLCHAIN_STATUS.MISSING],
    ]);
  });

  it('installs a missing one and says so in the activity', async () => {
    const { toolchains, store } = service();
    await expect(toolchains.ensure('agent')).resolves.toMatchObject({ source: 'provisioned' });
    expect(store.snapshot().activity.at(-1)?.message).toMatch(/agent 24\.0\.0 is ready/);
  });

  it('records a failed install as failed, with the reason', async () => {
    const { toolchains } = service();
    // A refusal a face can read: the daemon's code, the provisioner's sentence.
    await expect(toolchains.ensure('broken')).rejects.toMatchObject({
      code: EYWARIA_TPL_MF_ERROR_CODE.TOOLCHAIN_FAILED,
      message: expect.stringMatching(/could not be made ready: .*no build/),
    });
    expect(toolchains.list().find((each) => each.id === 'broken')).toMatchObject({
      status: TOOLCHAIN_STATUS.FAILED,
      progress: { message: 'the publisher has no build for this machine' },
    });
  });
});
