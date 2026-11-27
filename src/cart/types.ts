/** Cart state shared by the pure operations, storage and React provider. */

export interface CartLine {
  readonly id: string;
  readonly quantity: number;
}

export interface CartState {
  readonly menuLines: readonly CartLine[];
  readonly additionLines: readonly CartLine[];
}
