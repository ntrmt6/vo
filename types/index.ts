export interface Transaction {
  amount: number;
  note?: string;
  type: 'credit' | 'payment';
  createdAt: Date;
}

export interface Customer {
  _id: string;
  name: string;
  totalDue: number;
  history: Transaction[];
  createdAt: Date;
  updatedAt: Date;
}

export type MicStatus = 'idle' | 'listening' | 'processing' | 'error' | 'permission-denied';

export interface VoiceCommand {
  type: 'add-bill' | 'mark-paid' | 'check-due' | 'unknown';
  customerName?: string;
  amount?: number;
}
