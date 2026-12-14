/** One step of finding or installing a toolchain, as the provisioner announced it. */
export interface ToolchainProgress {
  readonly phase: string;
  readonly message: string;
  /** While downloading: bytes so far, and the size when the publisher said it. */
  readonly received?: number;
  readonly total?: number;
}
