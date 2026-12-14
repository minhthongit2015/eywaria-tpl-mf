import {
  ToolchainProvisionerImpl,
  type ToolchainEvent,
  type ToolchainProvisioner,
  type ToolchainSpec,
} from '@eywaria-libs/app-platform/toolchain';
import {
  ACTIVITY_LEVEL,
  EYWARIA_TPL_MF_ERROR_CODE,
  EywariaTplMfFailure,
  TOOLCHAIN_STATUS,
  type DaemonStateStore,
  type ToolchainState,
} from '@eywaria-tpl-mf/core';
import type { ToolchainService } from './ToolchainService';
import type { ToolchainServiceOptions } from './ToolchainServiceOptions';

/**
 * Turns the provisioner's progress into the daemon's state: every event it announces becomes the
 * toolchain's current step, so the CLI's live view and the Toolchains page draw an install as it
 * happens, from the change the store announces.
 */
export class ToolchainServiceImpl implements ToolchainService {
  readonly #store: DaemonStateStore;
  readonly #specs: readonly ToolchainSpec[];
  readonly #provisioner: ToolchainProvisioner;

  constructor(options: ToolchainServiceOptions) {
    this.#store = options.store;
    this.#specs = options.specs;
    this.#provisioner =
      options.provisioner ??
      new ToolchainProvisionerImpl({
        root: options.root,
        specs: options.specs,
        // The runtime this daemon runs on is the Node its tools get.
        present: { node: process.execPath },
        preferSystem: options.preferSystem,
        onEvent: (event) => this.#onEvent(event),
      });
    for (const spec of this.#specs) {
      this.#store.setToolchain({
        id: spec.id,
        displayName: spec.displayName,
        status: TOOLCHAIN_STATUS.UNKNOWN,
      });
    }
  }

  async survey(): Promise<void> {
    await Promise.all(
      this.#specs.map(async (spec) => {
        try {
          const found = await this.#provisioner.locate(spec.id);
          this.#store.setToolchain(
            found
              ? {
                  id: spec.id,
                  displayName: spec.displayName,
                  status: TOOLCHAIN_STATUS.READY,
                  version: found.version,
                  executable: found.executable,
                  source: found.source,
                }
              : { id: spec.id, displayName: spec.displayName, status: TOOLCHAIN_STATUS.MISSING },
          );
        } catch (error) {
          this.#fail(spec.id, error);
        }
      }),
    );
  }

  list(): readonly ToolchainState[] {
    return this.#store.snapshot().toolchains;
  }

  async ensure(id: string): Promise<ToolchainState> {
    const spec = this.#spec(id);
    try {
      const ready = await this.#provisioner.ensure(id);
      const state: ToolchainState = {
        id,
        displayName: spec.displayName,
        status: TOOLCHAIN_STATUS.READY,
        version: ready.version,
        executable: ready.executable,
        source: ready.source,
      };
      this.#store.setToolchain(state);
      this.#store.record({
        level: ACTIVITY_LEVEL.INFO,
        source: 'toolchains',
        message: `${spec.displayName} ${ready.version} is ready (${ready.source})`,
      });
      return state;
    } catch (error) {
      this.#fail(id, error);
      // What a face reads: the provisioner's sentence (no build for this machine, a refused checksum,
      // an unreachable registry) is written for the person, and the error stays the cause.
      throw new EywariaTplMfFailure(
        EYWARIA_TPL_MF_ERROR_CODE.TOOLCHAIN_FAILED,
        `${spec.displayName} could not be made ready: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }

  #spec(id: string): ToolchainSpec {
    const spec = this.#specs.find((candidate) => candidate.id === id);
    if (!spec) {
      throw new EywariaTplMfFailure(
        EYWARIA_TPL_MF_ERROR_CODE.TOOLCHAIN_UNKNOWN,
        `"${id}" is not a toolchain this app declares (${this.#specs.map((each) => each.id).join(', ')})`,
      );
    }
    return spec;
  }

  #onEvent(event: ToolchainEvent): void {
    const current = this.list().find((toolchain) => toolchain.id === event.toolchain);
    if (!current || event.phase === 'ready' || event.phase === 'failed') return;
    this.#store.setToolchain({
      ...current,
      status: TOOLCHAIN_STATUS.WORKING,
      progress: {
        phase: event.phase,
        message: event.message,
        ...(event.received === undefined ? {} : { received: event.received }),
        ...(event.total === undefined ? {} : { total: event.total }),
      },
    });
  }

  #fail(id: string, error: unknown): void {
    const spec = this.#spec(id);
    const message = error instanceof Error ? error.message : String(error);
    this.#store.setToolchain({
      id,
      displayName: spec.displayName,
      status: TOOLCHAIN_STATUS.FAILED,
      progress: { phase: 'failed', message },
    });
    this.#store.record({ level: ACTIVITY_LEVEL.ERROR, source: 'toolchains', message });
  }
}
