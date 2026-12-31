export interface McpTokenProps {
  id?: number;
  userId: number;
  name: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt?: Date | null;
  lastUsedAt?: Date | null;
  createdAt?: Date;
}

export class McpToken {
  readonly id?: number;
  readonly userId: number;
  readonly name: string;
  readonly tokenHash: string;
  readonly expiresAt: Date;
  readonly revokedAt: Date | null;
  readonly lastUsedAt: Date | null;
  readonly createdAt?: Date;

  constructor(props: McpTokenProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.name = props.name;
    this.tokenHash = props.tokenHash;
    this.expiresAt = props.expiresAt;
    this.revokedAt = props.revokedAt ?? null;
    this.lastUsedAt = props.lastUsedAt ?? null;
    this.createdAt = props.createdAt;
  }
}
