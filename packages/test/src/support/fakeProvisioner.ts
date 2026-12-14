import type {
  ProvisionedToolchain,
  ToolchainProvisioner,
} from '@eywaria-libs/app-platform/toolchain';

/** A provisioner that downloads nothing: `node` is on the machine, anything else installs at once. */
export function fakeProvisioner(found: readonly string[] = ['node']): ToolchainProvisioner {
  const ready = (id: string, source: ProvisionedToolchain['source']): ProvisionedToolchain => ({
    id,
    version: '24.0.0',
    executable: `/opt/${id}/bin/${id}`,
    source,
    pathEntries: [`/opt/${id}/bin`],
  });
  return {
    locate: async (id) => (found.includes(id) ? ready(id, 'system') : undefined),
    ensure: async (id) => {
      if (id === 'broken') throw new Error('the publisher has no build for this machine');
      return ready(id, found.includes(id) ? 'system' : 'provisioned');
    },
    installed: async () => [],
  };
}
